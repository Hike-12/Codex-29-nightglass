import { G, K } from "./kit.mjs";
import { pressModel } from "./model.mjs";
import {
  P,
  Z,
  plan,
  inset,
  repeat,
  ring,
  ribs,
  ports,
  seam,
  holes,
  line,
  socket,
} from "./solids.mjs";

const bankY = -24;
function pack({ block, shell }, x, F) {
  const y = bankY;
  const { cell: c } = pressModel();
  const height = c.gaps * c.spacing + (c.gaps + 1) * c.foil;
  const end = (81 - height) / 2;
  for (const z of [25, 106 - end])
    block("end-insulator", "ivory", plan(x, y, 54, 48, 4), z, end);
  const collector = c.width / 2 + c.offset + 1.75;
  block(
    "negative-bus",
    "alloy",
    plan(x - collector, y, 3.5, 24, 0.6),
    25,
    height + end,
  );
  block(
    "positive-bus",
    "copper",
    plan(x + collector, y, 3.5, 24, 0.6),
    25 + end,
    height + end,
  );
  for (let i = 0; i <= c.gaps; i++) {
    const z = 25 + end + i * (c.foil + c.spacing);
    const tab = plan(
      x + (i % 2 ? 1 : -1) * c.offset,
      y,
      c.width,
      c.depth,
      c.corner,
    );
    block("electrode", i % 2 ? "copper" : "alloy", tab, z, c.foil, {
      tone: "hi",
      bevel: 0,
    });
    if (i < c.gaps)
      block(
        "dielectric",
        "mica",
        plan(x, y, 54, 48, 3),
        z + c.foil,
        c.spacing,
        { bevel: 0.3, crease: "faint" },
      );
  }
  for (const front of [false, true]) {
    for (let i = 0; i < 3; i++) {
      const z = 25 + 27 * i;
      const windings = repeat(
        11,
        (j) =>
          seam(F, z + 1.5 + j * 2, 43, "faint") +
          seam(F, z + 2 + j * 2, 43, "hi"),
      );
      shell(
        "grading-coil",
        "copper",
        x,
        y,
        z,
        23,
        39,
        43,
        front,
        front ? windings : "",
      );
      shell(
        "mica-ring",
        "gun",
        x,
        y,
        z + 23,
        4,
        39,
        46,
        front,
        front ? seam(F, z + 25, 46, "mid") : "",
      );
    }
  }
}
export function capacitor(f, x) {
  const { group, block, disc, turn, hex, bolt, bolts } = f;
  group(x < 0 ? "west-cell" : "east-cell");
  const F = Z(x, bankY);
  const plinth = plan(x, bankY, 131, 130, 13);
  block("mount", "gun", plinth, 0, 7, {
    inner: inset(plinth, 7, 3, "mid") + line(K.sideSeam(plinth, 3, P)),
  });
  for (const [bx, by] of K.corners(plinth, 10)) {
    const B = Z(bx, by);
    disc("seat", "alloy", B, 7, 9, 6);
    hex("lock", "brass", B, 9, 13, 4.6, { inner: socket(B, 13, 3.6) });
  }
  disc("isolator", "rubber", F, 7, 11, 57);
  disc("base-flange", "alloy", F, 11, 17, 62, {
    inner: ring(F, 17, 60) + seam(F, 13, 62),
  });
  disc("bottom-gasket", "gun", F, 17, 21, 45);
  disc("barrel-foot", "copper", F, 21, 25, 46);
  pack(f, x, F);
  disc("neck", "brass", F, 106, 112, 44, { inner: ribs(F, 107, 111, 44, 84) });
  disc("pressure-plate", "alloy", F, 112, 118, 62, {
    inner: ring(F, 118, 60) + ring(F, 118, 49) + seam(F, 114, 62),
  });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    const R = Z(x + 54 * Math.cos(a), bankY + 54 * Math.sin(a));
    disc("lower-shoe", "gun", R, 17, 21, 5.6);
    hex("lower-nut", "brass", R, 21, 26, 5.1);
    disc("tension-rod", "alloy", R, 26, 106, 2.85);
    hex("upper-nut", "brass", R, 106, 110, 5.1);
    disc("upper-shoe", "gun", R, 110, 112, 5.6);
    bolt(R, 118, 4.8, { mat: "gun", name: "stud" });
  }
  disc("insulator-seat", "gun", F, 118, 124, 46, {
    inner: ring(F, 124, 44) + ports(F, 124, 41.5, 20, 1.75),
  });
  disc("collar", "brass", F, 124, 129, 38, { inner: seam(F, 126, 38, "hi") });
  for (let i = 0; i < 5; i++) {
    const z = 129 + i * 13;
    const radius = 45 - i * 1.4;
    turn(
      "porcelain-shed",
      "ivory",
      F,
      [
        [z, 24],
        [z + 3, 24],
        [z + 4, radius - 1.25],
        [z + 5, radius],
        [z + 7, radius],
        [z + 8, radius - 1],
        [z + 12, 25],
        [z + 13, 24],
      ],
      { tone: "mid", crease: "faint", inner: seam(F, z + 6.8, radius, "hi") },
    );
  }
  disc("contact-foot", "gun", F, 194, 200, 27, {
    inner: ribs(F, 195, 199, 27, 54),
  });
  disc("collector", "copper", F, 200, 205, 34, {
    inner: seam(F, 202, 34, "hi"),
  });
  const radius = (z) => 34 - 19 * ((z - 205) / 17) ** 2;
  const slope = (z) => (-38 * (z - 205)) / (17 * 17);
  turn(
    "corona-cap",
    "alloy",
    F,
    [
      [205, 34, 1],
      [213, radius(213), 1],
      [222, 15, 1],
    ],
    { smooth: { radius, slope }, rims: "none", tone: "hi" },
  );
  disc("neck-gasket", "rubber", F, 222, 225, 14);
  disc("terminal", "brass", F, 225, 232, 17, {
    inner: ribs(F, 226, 231, 17, 38, "lo", 0.1) + ring(F, 232, 15),
  });
  bolts(F, 232, 13.7, 6, 1.68);
  disc("socket", "gun", F, 232, 238, 11.4, {
    inner: holes(F, 238, 10.5, 18, 0.48),
  });
  disc("sleeve", "rubber", F, 238, 250, 8, {
    inner: repeat(4, (i) => seam(F, 240 + 2.5 * i, 8, "mid")),
  });
  disc("keeper", "copper", F, 250, 254, 8.5);
  return G.pointOf(F, 254, 0, 0);
}
