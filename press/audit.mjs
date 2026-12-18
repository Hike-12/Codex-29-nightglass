import { A } from "./kit.mjs";
import { P } from "./solids.mjs";
import { pressModel } from "./model.mjs";

const model = pressModel();
function poses() {
  const poses = new Map();
  function add(time, kv) {
    const { stroke, relay, latch } = model.at(time, kv);
    const key = [stroke, relay, latch].map((s) => s.toFixed(8)).join("/");
    if (!poses.has(key))
      poses.set(key, {
        shares: { stroke, relay, latch },
        label: `${time.toFixed(4)}s ${kv}kV`,
      });
  }
  // Translation space is separable. Sample each distinct actuator path at 60 Hz,
  // including the supply limits, the initial exposure and the exact end stops.
  for (const kv of [50, 96, 120]) {
    for (let i = 0; i <= Math.ceil(model.end * 60); i++) add(i / 60, kv);
    for (const t of [
      0,
      1.2,
      2.38,
      model.strike,
      model.held,
      model.open,
      model.end,
    ])
      add(t, kv);
  }
  return [...poses.values()];
}

// The parts move on separate axes. Require one ordering which
// satisfies every measured front/back pair in the entire sequence.
function order({ items, overlaps }, draft) {
  const next = items.map(() => new Set());
  const count = items.map(() => 0);
  function precedes(a, b) {
    if (next[a].has(b)) return;
    next[a].add(b);
    count[b]++;
  }
  for (const { a, b, front } of overlaps.pairs) {
    if (front[0].area >= overlaps.least) precedes(b, a);
    if (front[1].area >= overlaps.least) precedes(a, b);
  }
  const glass = items.findIndex((o) => o.marker === "glass");
  for (const [i, item] of items.entries())
    if (item.piece === "spindle") precedes(glass, i);
  const sorted = [];
  const ready = items.map((_, i) => i).filter((i) => !count[i]);
  while (ready.length) {
    ready.sort((a, b) => items[b].key - items[a].key);
    const i = ready.pop();
    sorted.push(items[i]);
    for (const j of next[i]) if (--count[j] === 0) ready.push(j);
  }
  if (sorted.length !== items.length) {
    const blocked = items.filter((_, i) => count[i]).map((x) => x.name);
    console.error(
      "No single painter order for",
      blocked.slice(0, 16).join(", "),
    );
    if (!draft) throw new Error("Fix the overlap in the geometry");
    return items.slice().sort((a, b) => a.key - b.key);
  }
  return sorted;
}

export function solve(R, { audit, draft }) {
  const frames = poses();
  const onset = frames.filter(
    ({ shares }, i) =>
      i % 4 === 0 || (shares.relay === 1 && shares.stroke > 0.6),
  );
  const states = draft ? [0, 0.5, 1] : [0, 1, ...onset];
  console.log(
    R.solids.length,
    "solids /",
    R.tubes.length,
    "routes /",
    states.length,
    "depth poses /",
    frames.length,
    "motion frames",
  );
  console.time("depth");
  const solved = A.settle(R, P, draft ? { states, step: 1 } : { states });
  console.timeEnd("depth");
  if (audit) {
    const result = A.auditOrExit(R, P, { frames, apart: true });
    if (result.depth.passing?.length)
      throw new Error("Unresolved painter constraint");
    if (A.failures(result)) throw new Error("Geometry audit failed");
  }
  return order(solved, draft);
}
