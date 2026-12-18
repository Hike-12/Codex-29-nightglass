import { G, K } from "./kit.mjs";
import {
  P,
  Z,
  plan,
  front,
  repeat,
  inset,
  line,
  ring,
  seam,
  ribs,
  ports,
  socket,
} from "./solids.mjs";

export function gantry(f) {
  const { group, block, disc, hex, bolt, port, route } = f;
  group("gantry");
  const rear = plan(0, -128, 108, 40, 1);
  for (const x of [-82, 82]) {
    const F = Z(x, -128);
    const foot = plan(x, -128, 46, 40, 5);
    block("foot", "gun", foot, 0, 10, { inner: inset(foot, 10, 2) });
    for (const [x1, y1] of K.corners(foot, 6)) bolt(Z(x1, y1), 10, 3.4);
    disc("boss", "alloy", F, 10, 19, 16.3, { inner: seam(F, 15, 16.3) });
    disc("packing", "brass", F, 19, 24, 14.7);
    disc("column", "gun", F, 24, 237, 13, {
      inner: ribs(F, 29, 232, 13, 22, "mid"),
    });
    disc("capital", "brass", F, 237, 243, 15.4, {
      inner: seam(F, 240, 15.4, "hi"),
    });
    disc("crown", "alloy", F, 243, 252, 18.5, { inner: seam(F, 249, 18.5) });
    const end = plan(Math.sign(x) * 80, -128, 52, 40, 3);
    block("column-saddle", "gun", end, 252, 24, {
      inner: inset(end, 276, 2.5) + line(K.sideSeam(end, 259, P), "mid"),
    });
    disc("washer", "alloy", F, 276, 279, 14.5);
    hex("anchor", "gun", F, 279, 286, 10, { inner: socket(F, 286, 9) });
  }
  block("rear-bridge", "iron", rear, 252, 24, {
    inner: inset(rear, 276) + line(K.sideSeam(rear, 259, P)),
  });
  const beam = plan(0, -57, 84, 102, 0);
  block("lower-flange", "alloy", beam, 252, 4);
  block("web", "gun", plan(0, -57, 44, 102, 0), 256, 16, {
    inner: repeat(
      7,
      (i) =>
        `<rect transform="${K.sideMatrix([22, -16 - 13.6 * i], 264, P, "right")}" x="-4" y="-4" width="8" height="8" rx="3" fill="#070c14" stroke="#65768b" stroke-width=".5"/>`,
    ),
  });
  block("upper-flange", "iron", beam, 272, 4, { inner: inset(beam, 276, 3) });
  for (const x of [-33, 33])
    for (const y of [-99, -57, -15]) bolt(Z(x, y), 276, 3.7);
  for (const sign of [-1, 1]) {
    const headBlock = plan(sign * 50.5, 17, 61, 46, 4);
    block("nose", "iron", headBlock, 252, 24, {
      inner: inset(headBlock, 276) + line(K.sideSeam(headBlock, 258, P), "mid"),
    });
  }
  for (const x of [-63, -33, 33, 63])
    bolt(G.frameAlong([x, 40, 267], front), 0, 3.65);
  for (const x of [-62, 62]) {
    const F = Z(x, 17);
    disc("feed-plate", "alloy", F, 276, 281, 13.5, {
      inner: ring(F, 281, 12.2, "mid"),
    });
    disc("feed-insulator", "ivory", F, 281, 288, 11, {
      inner: seam(F, 284, 11),
    });
    disc("feed-ring", "copper", F, 288, 291, 12);
    disc("feed-jacket", "rubber", F, 291, 298, 7.8, {
      inner: seam(F, 295, 7.8),
    });
    disc("feed-keeper", "brass", F, 298, 301, 8.6);
  }
  const C = Z(0, 17);
  for (const near of [false, true]) {
    const sleeve = (name, mat, z, h, r, details = "", bore = 12) =>
      f.shell(name, mat, 0, 17, z, h, bore, r, near, near ? details : "");
    sleeve("seal", "rubber", 233, 2, 14, "", 7.7);
    sleeve("packing", "brass", 235, 3, 16.6, "", 7.7);
    sleeve("guide", "alloy", 238, 9, 15.5, seam(C, 243, 15.5));
    sleeve("trunnion", "gun", 247, 32, 20, ribs(C, 250, 275, 20, 26, "mid"));
    sleeve("ram-flange", "gun", 279, 5, 23.8, seam(C, 281, 23.8, "mid"));
    sleeve(
      "cylinder",
      "alloy",
      284,
      38,
      17,
      ribs(C, 287, 318, 17, 32, "lo") + seam(C, 320, 17, "hi"),
    );
    for (let i = 0; i < 4; i++) {
      const z = 322 + i * 6;
      sleeve("heat-sink", "gun", z, 3, 19.4, seam(C, z + 2, 19.4, "mid"));
      sleeve("liner", "alloy", z + 3, 3, 16.5);
    }
    sleeve("ram-seal", "rubber", 346, 3, 17.5);
  }
  disc("valve", "copper", C, 349, 355, 23.8, {
    inner: seam(C, 352, 23.8) + ring(C, 355, 17) + ports(C, 355, 13.5, 8, 1.4),
  });
  for (const x of [-15, 15])
    for (const y of [2, 32]) {
      const A = Z(x, y);
      // Remove the two near studs with the half-flange that seats them.
      const cover = y > 17;
      disc("cylinder-stud", "brass", A, 284, 349, 1.42, { cover });
      bolt(A, 355, 2.4, { mat: "gun", cover });
    }
  hex("plug", "brass", C, 355, 362, 9, { inner: socket(C, 362, 7) });
  for (const x of [-38, 38]) {
    const F = Z(x, 17);
    disc("socket", "gun", F, 276, 282, 10.2, { inner: seam(F, 279, 10.2) });
    disc("guide-barrel", "iron", F, 282, 341, 8.5, {
      inner: ribs(F, 285, 338, 8.5, 14, "lo"),
    });
    disc("guide-bushing", "brass", F, 341, 344, 9.4);
    disc("guide-cap", "alloy", F, 344, 348, 9.5, { inner: ring(F, 348, 7.8) });
    hex("guide-vent", "gun", F, 348, 352, 5.5, { inner: socket(F, 352, 4.5) });
  }
  for (const y of [-90, -43]) {
    const a = port([-21, y, 276], [0, 0, 1], 2.1);
    const b = port([21, y, 276], [0, 0, 1], 2.1);
    route(
      "bypass-" + y,
      "copper",
      [a, [-21, y, 310], [21, y, 310], b],
      2.1,
      12,
    );
  }
}

export function spindle(f) {
  const { group, block, disc, slide, turn, bolt, hex } = f;
  group("spindle");
  const C = Z(0, 17);
  const ride = "stroke";
  for (const x of [-38, 38]) {
    const plate = plan(x, 17, 32, 36, 5);
    block("end-plate", "gun", plate, 247, 5, {
      inner: line(K.sideSeam(plate, 249, P), "mid"),
    });
    const F = Z(x, 17);
    const r = 9;
    disc("cylinder-end", "alloy", F, 239, 247, r, { inner: seam(F, 243, r) });
    disc("packing", "brass", F, 235, 239, r + 1.3);
    disc("wiper", "rubber", F, 233, 235, r - 1);
    slide("piston", "chrome", [x, 17, 233], 11, r - 3.25, ride);
    disc("rod-anchor", "brass", F, 219, 222, r, { ride });
    disc("rod-seat", "gun", F, 206, 210, 9, { ride });
    hex("rod-cap", "brass", F, 201, 206, 6.5, { ride });
  }
  disc("ram-foot", "brass", C, 219, 222, 14, { ride, inner: ring(C, 222, 11) });
  disc("ram", "chrome", C, 222, 340, 7.3, { ride, tone: "hi" });
  disc("piston", "copper", C, 340, 342, 11.4, { ride });
  disc("piston-ring", "rubber", C, 342, 344, 11.65, { ride });
  disc("piston-crown", "brass", C, 344, 346, 11.4, {
    ride,
    inner: ring(C, 346, 9),
  });
  const crosshead = plan(0, 17, 101, 33, 6);
  const [cx, cy] = K.iso([0, 17, 214.5], P);
  block("crosshead", "alloy", crosshead, 210, 9, {
    ride,
    inner:
      inset(crosshead, 219, 2) +
      `<rect id="grip" fill="none" x="${cx - 58}" y="${cy - 22}" width="116" height="48"><title>Drag to move the crosshead</title></rect>`,
  });
  for (const x of [-29, 29])
    bolt(G.frameAlong([x, 33.5, 214.5], front), 0, 2.4, { ride, mat: "gun" });
  disc("electrode-carrier", "gun", C, 205, 210, 16.5, { ride });
  for (let z = 190; z < 205; z += 5) {
    turn(
      "bushing",
      "ivory",
      C,
      [
        [z, 8],
        [z + 1, 8],
        [z + 2, 13],
        [z + 4, 13],
        [z + 5, 8],
      ],
      { ride },
    );
  }
  disc("chuck", "copper", C, 184, 190, 10, {
    ride,
    inner: ribs(C, 185, 189, 10, 26),
  });
  turn(
    "nib",
    "brass",
    C,
    [
      [177, 3],
      [181, 6],
      [184, 6],
    ],
    { ride, tone: "hi" },
  );
  turn(
    "tungsten",
    "chrome",
    C,
    [
      [172, 0.55],
      [176, 2],
      [177, 2],
    ],
    { ride, tone: "hi" },
  );
}
