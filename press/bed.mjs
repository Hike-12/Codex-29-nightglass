import { K, G } from "./kit.mjs";
import {
  P,
  Z,
  plan,
  front,
  side,
  ring,
  ribs,
  ports,
  repeat,
  line,
  inset,
  seam,
  holes,
} from "./solids.mjs";

function grille(x, y, z, width, count, face = "left") {
  const t = K.sideMatrix([x, y], z, P, face);
  const space = width / count;
  return `<g transform="${t}">${repeat(
    count,
    (i) =>
      `<rect x="${(i + 0.5) * space - width / 2 - 1.22}" y="-3.75" width="2.44" height="7.5" rx="1.22" fill="#080d15" stroke="#546173" stroke-width=".36"/>`,
  )}</g>`;
}

export function bed({ group, block, disc, bolt }) {
  group("foundation");
  for (const x of [-265, 0, 265])
    for (const y of [-119, 119]) {
      const F = Z(x, y);
      disc("sole", "rubber", F, -46, -40, 21, {
        ground: true,
        inner: seam(F, -42, 21),
      });
      disc("isolator", "brass", F, -40, -37, 18, { tone: "lo" });
      disc("shoe", "gun", F, -37, -33, 22, {
        inner: ribs(F, -36.4, -33.6, 22, 40),
      });
    }
  const pan = plan(0, 0, 604, 304, 19);
  block("pan", "gun", pan, -33, 6, {
    tone: "lo",
    inner: line(K.sideSeam(pan, -31, P)),
  });
  block("apron-groove", "rubber", plan(0, 0, 594, 294, 16), -27, 4);
  const body = plan(0, 0, 604, 304, 19);
  const service =
    repeat(6, (i) => grille((i - 2.5) * 86, 152, -16, 58, 13)) +
    repeat(3, (i) => grille(302, (i - 1) * 83, -16, 64, 15, "right"));
  block("apron", "iron", body, -23, 14, {
    inner: service + line(K.sideSeam(body, -21, P), "mid"),
  });
  for (const x of [-267, -172, -86, 0, 86, 172, 267])
    bolt(G.frameAlong([x, 152, -16], front), 0, 2.8);
  for (const y of [-126, -41, 41, 126])
    bolt(G.frameAlong([302, y, -16], side), 0, 2.8);
  block("gasket", "rubber", plan(0, 0, 600, 300, 18), -9, 2);
  const deck = plan(0, 0, 610, 310, 20);
  block("table", "iron", deck, -7, 7, {
    bevel: 1.4,
    inner: inset(deck, 0, 4, "mid") + inset(deck, 0, 6, "faint"),
  });
  for (const x of [-283, 283]) {
    for (const y of [-132, 132]) {
      const F = Z(x, y);
      disc("anchor-ring", "gun", F, 0, 1.4, 9, { inner: ring(F, 1.4, 7.8) });
      bolt(F, 1.4, 5);
    }
    const p = plan(x + Math.sign(x) * 12, -45, 9, 128, 4);
    block("guard-rail", "gun", p, 0, 3.6, { inner: inset(p, 3.6, 2, "lo") });
    for (const y of [-100, -45, 10])
      bolt(Z(x + Math.sign(x) * 12, y), 3.6, 2.4);
  }
  for (const x of [-111, 111]) {
    const p = plan(x, 137, 62, 12, 3);
    block("retainer", "gun", p, 0, 3, { inner: inset(p, 3, 1.4) });
    for (const dx of [-23, 23]) bolt(Z(x + dx, 137), 3, 2.5);
  }
}

export function platen({ group, disc, turn, bolts }) {
  group("platen");
  const F = Z(0, 17);
  disc("ground-plane", "gun", F, 0, 4, 133, {
    inner: ring(F, 4, 130) + ports(F, 4, 128, 42, 2.15),
  });
  disc("earth-return", "copper", F, 4, 9, 123, {
    inner: seam(F, 6.5, 123, "hi"),
  });
  turn(
    "skirt",
    "iron",
    F,
    [
      [9, 126],
      [12, 129],
      [18, 129],
      [20, 126],
    ],
    {
      inner: ribs(F, 12.45, 17.55, 129, 196, "lo"),
    },
  );
  disc("spacer", "rubber", F, 20, 22, 121);
  disc("jacket", "brass", F, 22, 27.5, 125, {
    inner: seam(F, 24, 125, "lo") + seam(F, 25, 125, "hi"),
  });
  disc("shoulder", "gun", F, 27.5, 32.5, 127, { inner: seam(F, 30, 127) });
  disc("clamping-rim", "alloy", F, 32.5, 38, 131, {
    inner:
      ring(F, 38, 129, "lo") +
      ring(F, 38, 119.5, "lo") +
      holes(F, 38, 128, 120, 0.55, "mid"),
  });
  bolts(F, 38, 124, 30, 3.15, { mat: "gun", name: "retaining-screw" });
  disc("seal", "rubber", F, 38, 40, 118.5);
  disc("backing-electrode", "copper", F, 40, 42, 117, {
    tone: "hi",
    inner: ring(F, 42, 115, "lo"),
  });
  const ticks = repeat(120, (i) => {
    const a = (i * Math.PI) / 60;
    return K.segment(
      G.pointOf(F, 46, 112.7, a),
      G.pointOf(F, 46, i % 10 === 0 ? 108.5 : i % 5 === 0 ? 110 : 111.5, a),
      P,
    );
  });
  disc("phosphor-glass", "glass", F, 42, 46, 114, {
    marker: "glass",
    tone: "hi",
    inner:
      ring(F, 46, 112.7, "mid") +
      line(ticks, "mid") +
      ring(F, 46, 108.5, "lo") +
      ring(F, 46, 3.6, "mid") +
      seam(F, 44, 114, "mid"),
  });
}
