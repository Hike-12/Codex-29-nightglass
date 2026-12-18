import { G, K } from "./kit.mjs";
import {
  Z,
  P,
  front,
  ring,
  plan,
  inset,
  repeat,
  line,
  seam,
  ribs,
  socket,
  ports,
} from "./solids.mjs";

function dial(x, k) {
  const where = K.sideMatrix([x, 143], 40, P, "left");
  const p = (i, r) => {
    const a = ((i * 4.5 - 108) * Math.PI) / 180;
    return [r * Math.sin(a), -r * Math.cos(a)]
      .map((n) => n.toFixed(3))
      .join(" ");
  };
  return `<g transform="${where}" class="meter">
    <circle r="22.7" fill="#e5dec8" stroke="#776752" stroke-width=".8"/>
    <circle r="19.6" fill="none" stroke="#3c3733" stroke-width=".42"/>
    <path d="${repeat(49, (i) => `M${p(i, 19.6)}L${p(i, i % 8 ? 17.85 : 15.8)}`)}" stroke="#312b24" fill="none" stroke-width=".65"/>
    <path d="${repeat(7, (i) => `M${p(i * 8, 19.6)}L${p(i * 8, 15.4)}`)}" stroke="#312b24" stroke-width="1.15"/>
    ${repeat(4, (i) => `<text transform="translate(${p(i * 16, 12.75)})" y="1.5" text-anchor="middle" font-size="4.4" font-weight="650" fill="#30281f">${i * (k === "voltage" ? 40 : 10)}</text>`)}
    <text y="12" text-anchor="middle" font-size="6" font-weight="650" fill="#342b23">${k === "voltage" ? "kV" : "J"}</text>
    <path data-needle="${k}" d="M-1.18 4 L-.44 -15.6 L0 -18.7 L.44 -15.6 L1.18 4 Z" fill="#af331b"/>
    <circle r="2.85" fill="#20252d"/><circle r="1.5" fill="#a8875e"/><circle r=".62" fill="#ffe6bf"/>
  </g>`;
}

export function relay(f, x) {
  const { group, block, disc, bolt, hex, slide } = f;
  const ride = "relay",
    cover = true,
    y = 101;
  group(x < 0 ? "west-switch" : "east-switch");
  const base = plan(x, 99, 114, 76, 6);
  block("floor", "iron", base, 0, 7, { inner: inset(base, 7, 2.4) });
  block("back", "gun", plan(x, 66, 108, 6, 0.8), 7, 67);
  for (const s of [-1, 1]) {
    const rx = x + 51 * s;
    block("cheek", "iron", plan(rx, 100, 6, 62, 0.75), 7, 67);
    bolt(Z(rx, 80), 74, 2, { cover: false });
    const C = Z(x + s * 25, y);
    disc("shoe-mount", "alloy", C, 7, 11, 11.8, {
      inner: ports(C, 11, 10.65, 8, 0.78),
    });
    disc("standoff", "ivory", C, 11, 18, 9.5, { inner: seam(C, 14.5, 9.5) });
    hex("electrode-nut", "brass", C, 18, 23, 11);
    disc("anvil", "copper", C, 23, 27, 10, { inner: ribs(C, 24, 26, 10, 24) });
    disc("landing", "chrome", C, 27, 29, 8.5);
    disc("contact", "chrome", C, 42, 44, 8.5, { ride });
    disc("contact-pad", "copper", C, 44, 46, 11, { ride });
    disc("bridge-lock", "brass", C, 51, 54, 7, {
      ride,
      inner: socket(C, 54, 5),
    });
    const B = Z(x + s * 42, y);
    disc("post-foot", "gun", B, 7, 12, 4.25);
    disc("post", "alloy", B, 12, 64, 3);
    disc("post-top", "brass", B, 64, 66, 4);
    bolt(B, 71, 3);
  }
  block("shorting-bar", "copper", plan(x, y, 72, 22, 4), 46, 5, { ride });
  block("yoke", "gun", plan(x, y, 92, 23, 4), 66, 5);
  const C = Z(x, y);
  disc("bridge-insulator", "ivory", C, 51, 55, 10, { ride });
  slide("armature", "chrome", [x, y, 61], 6, 4.4, ride);
  disc("return-spring-housing", "alloy", C, 61, 66, 9, {
    inner: seam(C, 63, 9),
  });
  const face = plan(x, 134, 108, 6, 1);
  const trim = repeat(2, (i) => {
    const dx = x + (2 * i - 1) * 40;
    return `<g transform="${K.sideMatrix([dx, 137], 40, P, "left")}">${repeat(
      7,
      (j) =>
        `<rect x="-6.75" y="${j * 4.5 - 14.5}" width="13.5" height="2.25" rx="1.1" fill="#090d12" stroke="#445260" stroke-width=".38"/>`,
    )}</g>`;
  });
  block("inspection-door", "iron", face, 7, 67, {
    cover,
    inner: trim + line(K.sideSeam(face, 11, P)),
  });
  // The lid stops inboard of the cheek fasteners.
  const lid = plan(x, 99, 96, 70, 2);
  block("lid", "gun", lid, 74, 4, {
    cover,
    inner:
      inset(lid, 78, 3.4, "mid") +
      inset(lid, 78, 5.4, "lo") +
      `<g transform="${K.topMatrix([x, 99], 78, P)}">${repeat(
        11,
        (i) =>
          `<rect x="${i * 5.5 - 29}" y="-18" width="3" height="36" rx="1.5" fill="#080d14" stroke="#4a5666" stroke-width=".44"/>`,
      )}</g>`,
  });
  for (const dx of [-40, 40])
    for (const dy of [-26, 26]) bolt(Z(x + dx, 99 + dy), 78, 2.7, { cover });
  const M = G.frameAlong([x, 137, 40], front);
  disc("meter-shoe", "rubber", M, 0, 2, 30, { cover });
  disc("bezel", "brass", M, 2, 5, 28, {
    cover,
    inner: ring(M, 5, 26.6, "hi") + ports(M, 5, 25.4, 8, 1.25),
  });
  disc("lens", "gun", M, 5, 6, 23.75, {
    cover,
    inner: dial(x, x < 0 ? "voltage" : "energy"),
  });
  for (const dx of [-47, 47])
    for (const z of [16, 65]) {
      const F = G.frameAlong([x + dx, 137, z], front);
      bolt(F, 0, 3.2, { cover });
    }
}
