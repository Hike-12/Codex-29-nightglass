// Serialized verbatim into the exhibit. All times here are seconds on the replay clock.
export function pressModel() {
  // Two parallel packs of 17 staggered plates. Only the facing area counts.
  // Dimensions are millimetres. The spacer thickness sets the nominal 2 nF.
  const cell = {
    gaps: 16,
    foil: 0.75,
    width: 50,
    depth: 46,
    corner: 2,
    offset: 2.5,
    permittivity: 25,
  };
  const eps = 8.8541878128e-12 * cell.permittivity;
  const area =
    ((cell.width - 2 * cell.offset) * cell.depth -
      (4 - Math.PI) * cell.corner ** 2) *
    1e-6;
  cell.spacing = ((eps * cell.gaps * area) / 2e-9) * 1e3;
  const C = (2 * eps * cell.gaps * area) / (cell.spacing * 1e-3),
    chargeRC = 90e6 * C,
    load = 12_500,
    pulseRC = load * C;
  const strike = 2.4,
    stretch = 10_000,
    // Quantize the stops to the replay clock so a range input can reach them.
    open = Number((strike + 7 * pulseRC * stretch).toFixed(9)),
    end = Number((open + 1.4).toFixed(9));
  const held = strike + 0.42;
  const rest = 126,
    travel = rest - 25,
    bridgeTravel = 13,
    latchTravel = 14;
  const lower = [1.2, 2.38],
    lift = [open + 0.2, end];
  const limit = (f) => Math.min(1, Math.max(0, f));
  const ramp = (a, b, t) => {
    const f = limit((t - a) / (b - a));
    return f * f * f * (10 + f * (-15 + f * 6));
  };
  const phase = (t) =>
    t === 0
      ? "Ready"
      : t < lower[0]
        ? "Charging"
        : t < strike
          ? "Lowering"
          : t < open
            ? "Discharging"
            : t < end
              ? "Retracting"
              : "Complete";
  function at(time, supply) {
    const t = Math.max(0, Math.min(end, time));
    const target = Math.max(50, Math.min(120, supply));
    const gate = ramp(...lower, t) - ramp(...lift, t);
    const stroke = ((rest - 0.5 * target) * gate) / travel;
    const relay = ramp(strike - 0.45, strike, t) - ramp(open, open + 0.2, t);
    const latch = ramp(0.04, 0.73, t) - ramp(end - 0.52, end, t);
    const initial =
      target * 1000 * (1 - Math.exp(-Math.min(t, strike) / chargeRC));
    const elapsed = (Math.max(strike, Math.min(open, t)) - strike) / stretch;
    const decay = Math.exp(-elapsed / pulseRC);
    const v = initial * decay * Math.exp(-Math.max(0, t - open) / chargeRC);
    const energy = 0.5 * C * v * v;
    const delivered = 0.5 * C * initial * initial * (1 - decay * decay);
    const current = t < strike || t >= open ? 0 : v / load;
    const exposure = 1 - decay * decay;
    const gap = rest - stroke * travel;
    const reach = 54 + (55 * (target - 50)) / 70;
    const radius = reach * Math.pow(exposure, 0.31);
    return {
      t,
      target,
      stroke,
      relay,
      latch,
      gap,
      v,
      energy,
      current,
      delivered,
      elapsed,
      exposure,
      radius,
      reach,
      arc:
        Math.sqrt(current / (120000 / load)) *
        ramp(0, 0.000003, elapsed) *
        (1 - ramp(open - 0.3, open, t)),
      phase: phase(t),
    };
  }
  // Invert the same minimum-jerk curve so the hand never drives the head
  // independently of the locks, switch contacts, charge or saved exposure.
  function timeAtGap(gap, supply, returning) {
    const down = limit((rest - gap) / (rest - at(strike, supply).gap));
    const goal = returning ? 1 - down : down;
    let [lo, hi] = returning ? lift : lower;
    if (goal === 0) return lo;
    if (goal === 1) return hi;
    const a = lo,
      b = hi;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) * 0.5;
      if (ramp(a, b, mid) < goal) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }
  return {
    at,
    timeAtGap,
    rest,
    travel,
    bridgeTravel,
    latchTravel,
    end,
    strike,
    open,
    held,
    cell,
    C,
  };
}
