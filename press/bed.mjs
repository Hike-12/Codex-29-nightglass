import { K, G } from "./kit.mjs";
import { pressModel } from "./model.mjs";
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

// Contact shadows fall on the deck, clipped to its own top surface.
function interruptions(deck) {
  const outline = K.pathOf(K.roundedPlan(deck, 8), true);
  const objects = [
    plan(-210, 99, 114, 76, 6),
    plan(210, 99, 114, 76, 6),
    plan(-207, -24, 131, 130, 13),
    plan(207, -24, 131, 130, 13),
    plan(-82, -128, 46, 40, 5),
    plan(82, -128, 46, 40, 5),
  ];
  const footprint = objects
    .map((p) => K.pathOf(K.roundedPlan(p), true))
    .join("");
  return `<g transform="${K.topMatrix([0, 0], 0, P)}">
    <defs><clipPath id="face"><path d="${outline}"/></clipPath>
      <filter id="contact" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.3"/></filter></defs>
    <g clip-path="url(#face)" fill="#070c13">
      <g filter="url(#contact)" opacity=".62" transform="translate(3 -1)">
        <path d="${footprint}"/><circle cx="0" cy="17" r="135"/>
        ${[-1, 1].map((s) => `<rect transform="translate(0 17) rotate(${s < 0 ? 138 : 42})" x="144" y="-17" width="36" height="34" rx="3"/>`).join("")}
      </g>
    </g>
  </g>`;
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
    inner:
      interruptions(deck) +
      inset(deck, 0, 4, "mid") +
      inset(deck, 0, 6, "faint"),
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
}

export function latch({ group, casting, disc, hex, bolt, slide }, sign) {
  group(sign < 0 ? "west-lock" : "east-lock");
  const a = (Math.PI * 42) / 180;
  const X = sign * Math.cos(a),
    Y = Math.sin(a);
  const axis = [X, Y, 0];
  const plane = (z) => G.frameAlong([0, 17, z], axis);
  const foot = (r, d = 0) => Z(r * X - Y * d, 17 + r * Y + X * d);
  const move = axis.map((c) => -c * pressModel().latchTravel);
  const moving = { ride: "latch", move };
  casting("flange", "gun", plane(3), 144, 178, 31, 6, 1.4);
  for (const r of [149, 173])
    for (const d of [-10.5, 10.5]) {
      bolt(foot(r, d), 6, 2.8);
    }
  const upright = foot(161);
  disc("boss", "brass", upright, 6, 10, 10.5, {
    inner: seam(upright, 8, 10.5, "hi"),
  });
  disc("pedestal", "iron", upright, 10, 32, 8.5, {
    inner: ribs(upright, 12, 30, 8.5, 16, "mid"),
  });
  disc("shoulder", "alloy", upright, 32, 36, 10);
  const F = plane(46);
  casting("barrel", "iron", F, 152, 173, 21, 20, 2);
  disc("port", "gun", F, 173, 175, 8.5);
  hex("bleed", "brass", F, 175, 179, 6, { inner: ring(F, 179, 3.5, "lo") });
  disc("gland", "brass", F, 149, 152, 8.5);
  disc("wiper", "gun", F, 148, 149, 6.5);
  slide("shank", "chrome", G.pointOf(F, 148, 0, 0), 4, 4, "latch", move);
  casting("shoe", "brass", F, 134, 144, 16, 12, 1.5, moving);
  casting("pad", "gun", plane(39), 134, 144, 12, 2, 0.35, moving);
  bolt(foot(139), 52, 3.5, { ...moving, mat: "alloy" });
  for (const d of [-5, 5]) bolt(foot(163, d), 56, 2.4, { mat: "gun" });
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
  bolts(F, 38, 124, 30, 3.15, {
    mat: "gun",
    name: "retaining-screw",
    phase: Math.PI / 30,
  });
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
      '<g opacity=".44">' +
      repeat(4, (i) => ring(F, 46, (i + 1) * 25, "mid")) +
      "</g>" +
      ring(F, 46, 3.6, "mid") +
      seam(F, 44, 114, "mid"),
  });
}
