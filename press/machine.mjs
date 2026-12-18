import { foundry } from "./solids.mjs";
import { bed, platen } from "./bed.mjs";
import { capacitor, bankY } from "./banks.mjs";
import { gantry, spindle } from "./head.mjs";
import { relay } from "./relays.mjs";

export function machine(cut = false) {
  const f = foundry({ cut });
  bed(f);
  platen(f);
  gantry(f);
  spindle(f);
  for (const s of [-1, 1]) {
    const terminal = capacitor(f, s * 207);
    relay(f, s * 210);
    f.group(s < 0 ? "west-bus" : "east-bus");
    f.route(
      "high-lead",
      "cord",
      [terminal, [s * 207, bankY, 354], [s * 52, 17, 354], [s * 52, 17, 301]],
      5.7,
      62,
      { wrap: 3.1, limp: true },
    );
    for (const [i, z] of [51, 28].entries()) {
      const y = 77 + 34 * i;
      const a = f.port([s * 264, y, z], [s, 0, 0], 1.9);
      const b = f.port([s * 279, y, 0], [0, 0, 1], 1.9);
      f.route("return-" + i, "copper", [a, [s * 279, y, z], b], 1.9, 9);
    }
  }
  return f.R;
}
