import { A, G, K, T } from "./kit.mjs";
import { pressModel } from "./model.mjs";

export const W = 930,
  H = 686;
const { travel, bridgeTravel } = pressModel();
const moves = { stroke: [0, 0, -travel], relay: [0, 0, -bridgeTravel] };
const azimuth = 68,
  elevation = 28;
export const P = K.fitProjection(
  [
    [-305, 155, -45],
    [305, -155, 0],
    [305, 155, -45],
    [-305, -155, 0],
    [-158, -10, 391],
    [158, -10, 391],
    [-69, -123, 295],
    [0, 17, 369],
  ],
  W,
  H,
  { pad: 18, azimuth, elevation },
);

const up = [0, 0, 1];
export const front = [0, 1, 0],
  side = [1, 0, 0];
export const Z = (x, y) => G.frameAlong([x, y, 0], up);
const at = (F, s) => G.pointOf(F, s, 0, 0);
export const plan = (x, y, w, d, r = 2) => ({
  x: x - w / 2,
  y: y - d / 2,
  w,
  d,
  r,
});
export const repeat = (n, fn) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
export const line = (d, tone = "lo") => K.lineSvg(d, { tone });
export const ring = (F, s, r, tone) => line(G.circleOf(F, s, r, P), tone);
export const seam = (F, s, r, tone) => line(G.arcOf(F, s, r, P), tone);
export const inset = (p, z, n = 3, tone = "lo") =>
  line(
    K.pathOf(
      K.roundedPlan(
        {
          x: p.x + n,
          y: p.y + n,
          w: p.w - 2 * n,
          d: p.d - 2 * n,
          r: Math.max(0.5, p.r - n),
        },
        8,
      ).map(([x, y]) => K.iso([x, y, z], P)),
      true,
    ),
    tone,
  );
export const holes = (F, z, r, n, size = 0.65, tone = "hi") =>
  K.dotsSvg(G.dotsOf(F, z, r, n, P, { all: true }), { size, tone });
export const ribs = (F, z0, z1, r, n, tone = "lo", twist = 0) =>
  K.fadedSvg(
    G.ribsOf(F, z0, z1, r, n, P, { fade: [0.06, 0.62], seams: true, twist }),
    { tone },
  );
const hexagon = (F, z, r) =>
  K.pathOf(
    Array.from({ length: 6 }, (_, i) =>
      K.iso(G.pointOf(F, z, r, (i * Math.PI) / 3), P),
    ),
    true,
  );
export function socket(F, z, r) {
  return (
    ring(F, z, r * 0.78, "lo") +
    `<path d="${hexagon(F, z, r * 0.48)}" fill="#0a1018"/>`
  );
}
export function ports(F, z, r, n, size = 2.5) {
  return repeat(n, (i) => {
    const C = G.frameAlong(G.pointOf(F, z, r, (i * 2 * Math.PI) / n), F.a);
    return (
      `<path d="${G.circleOf(C, 0, size, P)}" fill="#111923" stroke="var(--anatomy-mid)" stroke-width=".42"/>` +
      line(hexagon(C, 0, size * 0.58), "lo")
    );
  });
}

export function foundry({ cut = false } = {}) {
  const R = A.recorder(P, { order: [...Object.keys(moves), "latch"] });
  let piece = "deck";
  const group = (name) => {
    piece = name;
  };
  function record(name, material, center, draw, body, options) {
    if (options.cover && cut) return;
    const id = R.nameFor(piece + "." + name);
    const { ride, cover = false, marker = "" } = options;
    const move = options.move ?? moves[ride];
    const shape = body({ name: id, ground: !!options.ground });
    const svg = `<g class="${material}${cover ? " shutter" : ""}" data-part="${id}"${ride ? ` data-drive="${ride}" data-vector="${K.axisVector(P, move).join(",")}"` : ""}${marker ? ` id="${marker}"` : ""}>${draw()}</g>`;
    R.put({
      name: id,
      piece,
      ride,
      move,
      at: center,
      shapes: [R.solid(shape)],
      svg,
      marker,
      cover,
    });
  }
  function paint(paths, options) {
    const { tone = "mid", crease = "lo", inner = "" } = options;
    return K.solidSvg(paths, { tone, crease, inner });
  }
  function block(name, mat, p, z, h, o = {}) {
    const { x, y, w, d } = p;
    const b = o.bevel ?? Math.min(0.85, h * 0.28);
    record(
      name,
      mat,
      [x + w / 2, y + d / 2, z + h / 2],
      () => paint(K.slabOf(p, z, h, P, 8, b), o),
      (meta) => A.slab(p, z, h, meta),
      o,
    );
  }
  function disc(name, mat, F, a, b, r, o = {}) {
    const bevel = o.bevel ?? Math.min(0.58, r * 0.15, (b - a) * 0.29);
    record(
      name,
      mat,
      at(F, (a + b) / 2),
      () => paint(G.disc(a, b, r, F, P, { bevel }), o),
      (meta) => A.disc(F, a, b, r, meta),
      o,
    );
  }
  function shell(name, mat, x, y, z, h, inside, outside, near, inner = "") {
    // Two sectional casings split in the parting plane of this camera.
    // The front face must never share an order key with the rear face.
    const start = ((P.azimuth - 90 + (near ? 0 : 180)) * Math.PI) / 180;
    const arc = (r) =>
      Array.from({ length: 41 }, (_, i) => {
        const theta = start + (Math.PI * i) / 40;
        return [x + r * Math.cos(theta), y + r * Math.sin(theta)];
      });
    const poly = arc(outside).concat(arc(inside).reverse());
    const side = near ? 1 : -1;
    record(
      name,
      mat,
      [
        x + side * outside * Math.cos(start + Math.PI / 2),
        y + side * outside * Math.sin(start + Math.PI / 2),
        z + h / 2,
      ],
      () => paint(K.extrude(poly, z, h, P, { convex: false }), { inner }),
      (meta) => A.extruded(poly, z, h, meta),
      { cover: near },
    );
  }
  function turn(name, mat, F, profile, o = {}) {
    const { smooth = false } = o;
    record(
      name,
      mat,
      at(F, (profile[0][0] + profile.at(-1)[0]) / 2),
      () =>
        paint(G.solidOf(profile, F, P, { smooth, rims: o.rims ?? "all" }), o),
      (meta) => A.solid(F, profile, { ...meta, radius: smooth?.radius }),
      o,
    );
  }
  function hex(name, mat, F, a, b, r, o = {}) {
    const poly = Array.from({ length: 6 }, (_, i) => [
      r * Math.cos((i * Math.PI) / 3),
      r * Math.sin((i * Math.PI) / 3),
    ]);
    record(
      name,
      mat,
      at(F, (a + b) * 0.5),
      () => paint(G.prismOf(F, poly, a, b, P), o),
      (meta) => A.prism(F, poly, a, b, meta),
      o,
    );
  }
  function bolt(F, z, r = 3, options = {}) {
    const { mat = "alloy", name = "cap-screw", ...o } = options;
    const end = z + r * 0.65;
    disc(name, mat, F, z, end, r, { ...o, inner: socket(F, end, r) });
  }
  function bolts(F, z, d, n, size = 3, { phase = 0, ...o } = {}) {
    for (let i = 0; i < n; i++)
      bolt(
        G.frameAlong(G.pointOf(F, z, d, phase + (i * 2 * Math.PI) / n), F.a),
        0,
        size,
        o,
      );
  }
  function slide(name, mat, base, len, r, ride, move = moves[ride]) {
    const F = G.frameAlong(base, move);
    const stroke = Math.hypot(...move);
    const id = "guide-" + R.items.length;
    const rod = G.rodOut(F, 0, len, r, P, { stroke });
    record(
      name,
      mat,
      at(F, len / 2),
      () =>
        `<clipPath id="${id}"><path data-hold="" d="${rod.clip}"/></clipPath><g clip-path="url(#${id})">${paint(rod.paths, { tone: "hi" })}</g>`,
      (meta) => A.slide(F, 0, len, r, meta),
      { ride, move },
    );
  }
  function casting(name, mat, F, p0, p1, w, h, bevel, o = {}) {
    const u = w / 2,
      v = h / 2,
      k = bevel;
    const outline = [
      [-u + k, -v],
      [u - k, -v],
      [u, -v + k],
      [u, v - k],
      [u - k, v],
      [-u + k, v],
      [-u, v - k],
      [-u, -v + k],
    ];
    record(
      name,
      mat,
      at(F, (p0 + p1) / 2),
      () => paint(G.prismOf(F, outline, p0, p1, P), o),
      (meta) => A.prism(F, outline, p0, p1, meta),
      o,
    );
  }
  function route(label, mat, knots, r, bend, { wrap, limp = false } = {}) {
    const points = bend ? G.fillet(knots, bend, 12, { P, tube: r }) : knots;
    const name = piece + "." + label;
    const rings = wrap
      ? {
          pitch: wrap,
          twist: 0.78,
          cross: true,
          fade: [0.12, 0.82],
          tone: "mid",
        }
      : null;
    R.route(name, points, r, { piece, limp });
    T.tubePieces(points, r, P, { maxLength: 24, spacing: 2.1, rings }).forEach(
      (p, i) => {
        R.put({
          name: name + ":" + i,
          piece,
          at: p.mid,
          route: name,
          chunk: i,
          shapes: [A.tube(p.points, p.radii)],
          svg: `<g class="${mat}" data-run="${name}">${T.tubeSvg(p, { tone: "mid" })}</g>`,
        });
      },
    );
  }
  // A port is built from the case outward. The returned face is the route terminal.
  function port(
    origin,
    axis,
    r,
    { mat = "brass", name = "union", insulated = false } = {},
  ) {
    const F = G.frameAlong(origin, axis);
    disc(name + "-seat", "gun", F, 0, 0.54 * r, 1.98 * r);
    hex(name + "-nut", mat, F, 0.54 * r, 1.65 * r, 1.66 * r);
    disc(
      name + "-liner",
      insulated ? "rubber" : "alloy",
      F,
      1.65 * r,
      2.8 * r,
      1.28 * r,
      {
        inner: seam(F, 2.15 * r, 1.28 * r, "mid") + seam(F, 2.5 * r, 1.28 * r),
      },
    );
    disc(name + "-lip", mat, F, 2.8 * r, 3.15 * r, 1.43 * r);
    return at(F, 3.15 * r);
  }
  return {
    R,
    group,
    block,
    disc,
    turn,
    hex,
    bolt,
    bolts,
    slide,
    route,
    port,
    shell,
    casting,
  };
}
