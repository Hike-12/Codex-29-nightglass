import { foundry } from "./solids.mjs";
import { bed, latch, platen } from "./bed.mjs";
import { capacitor } from "./banks.mjs";
import { gantry, spindle } from "./head.mjs";
import { relay } from "./relays.mjs";

function lead(a, b) {
  // Cubic cable arch with straight axial entries at both strain reliefs.
  const u = [a[0], a[1], a[2] + 7],
    v = [b[0], b[1], b[2] + 7];
  const bend = Array.from({ length: 81 }, (_, i) => {
    const t = i / 80,
      r = 1 - t,
      q = t * t * (3 - 2 * t);
    return [
      u[0] + (v[0] - u[0]) * q,
      u[1] + (v[1] - u[1]) * q,
      r * r * r * u[2] +
        3 * r * r * t * 421 +
        3 * r * t * t * 419 +
        t * t * t * v[2],
    ];
  });
  return [a, ...bend, b];
}

export function machine(cut = false) {
  const f = foundry({ cut });
  bed(f);
  platen(f);
  gantry(f);
  spindle(f);
  for (const s of [-1, 1]) {
    latch(f, s);
    const terminal = capacitor(f, s * 207);
    relay(f, s * 210);
    f.group(s < 0 ? "west-bus" : "east-bus");
    const charge = f.port([s * 164, 34, 7], [0, 0, 1], 2.8, {
      insulated: true,
    });
    const contact = f.port([s * 210 + 17, 66, 79], [0, 0, 1], 2.8, {
      insulated: true,
    });
    f.route(
      "charging-cable",
      "cord",
      [charge, [s * 164, 34, 126], [contact[0], 66, 126], contact],
      2.8,
      24,
      { limp: true, wrap: 4.5 },
    );
    f.route("high-lead", "cord", lead(terminal, [s * 62, 17, 301]), 5.7, 0, {
      wrap: 3.4,
      limp: true,
    });
    for (const [i, z] of [51, 28].entries()) {
      const y = 77 + 34 * i;
      const a = f.port([s * 264, y, z], [s, 0, 0], 1.9);
      const b = f.port([s * 279, y, 0], [0, 0, 1], 1.9);
      f.route("return-" + i, "copper", [a, [s * 279, y, z], b], 1.9, 9);
    }
  }
  return f.R;
}
