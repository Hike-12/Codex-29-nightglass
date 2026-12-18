export type Point = [number, number, number];
export type ScreenPoint = [number, number];
type Material =
  "granite" | "enamel" | "steel" | "brass" | "copper" | "glass" | "rubber";
type Owner =
  | "bench"
  | "source"
  | "splitter"
  | "plate"
  | "fixed"
  | "slide"
  | "shaft"
  | "wheel"
  | "detector"
  | "cover";
type Transform = (point: Point) => Point;
type Face = { vertices: Point[]; normal: Point };
type Part = { faces: Face[]; material: Material; owner: Owner; front: boolean };

export const view = { width: 900, height: 525 };
const near: Point = [0.62, -0.66, 0.43];
const light: Point = [-0.55, -0.46, 0.7];
const colors: Record<Material, string[]> = {
  granite: ["#716e61", "#938d77", "#afa88f", "#c7bea2", "#d4cbb1"],
  enamel: ["#5e6255", "#828776", "#a7ad96", "#bec2a7", "#d2d4bc"],
  steel: ["#242d2b", "#384641", "#52605a", "#6c7a70", "#89958a"],
  brass: ["#534832", "#7e6b45", "#a28a53", "#c8ad71", "#dac18b"],
  copper: ["#693925", "#915839", "#b37952", "#ce966a", "#dfa881"],
  glass: ["#476248", "#648569", "#84a47a", "#abc598", "#d2dfb0"],
  rubber: ["#232922", "#30372c", "#3f473a", "#4e5547", "#636b5a"],
};

const add = (a: Point, b: Point): Point => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];
const sub = (a: Point, b: Point): Point => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = (a: Point): Point => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mid = (points: Point[]): Point => {
  const sum = points.reduce(add, [0, 0, 0]);
  return [
    sum[0] / points.length,
    sum[1] / points.length,
    sum[2] / points.length,
  ];
};

function project([x, y, z]: Point): ScreenPoint {
  return [450 + 0.925 * x + 0.874 * y, 308 + 0.404 * x - 0.429 * y - 1.145 * z];
}

function mesh(center: Point, polygons: Point[][]) {
  return polygons.map((vertices): Face => {
    let normal = normalize(
      cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0])),
    );
    if (dot(normal, sub(mid(vertices), center)) < 0)
      normal = [-normal[0], -normal[1], -normal[2]];
    return { vertices, normal };
  });
}

function box(center: Point, length: number, width: number, height: number) {
  const [a, b, c, d, e, f, g, h] = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ].map(([x, y, z]) =>
    add(center, [(x * length) / 2, (y * width) / 2, (z * height) / 2]),
  );
  return mesh(center, [
    [a, b, c, d],
    [e, f, g, h],
    [a, b, f, e],
    [b, c, g, f],
    [c, d, h, g],
    [d, a, e, h],
  ]);
}

function cylinder(
  center: Point,
  radius: number,
  length: number,
  axis: "x" | "y" | "z",
  segments: number,
  endRadius = radius,
) {
  const ring = (side: number, r: number) =>
    Array.from({ length: segments }, (_, i) => {
      const angle = (2 * Math.PI * i) / segments;
      const u = r * Math.cos(angle);
      const v = r * Math.sin(angle);
      const w = (side * length) / 2;
      return add(
        center,
        axis === "x" ? [w, u, v] : axis === "y" ? [u, w, v] : [u, v, w],
      );
    });
  const a = ring(-1, radius);
  const b = ring(1, endRadius);
  return mesh(center, [
    a,
    b,
    ...a.map((point, i) => {
      const j = (i + 1) % segments;
      return [point, a[j], b[j], b[i]];
    }),
  ]);
}

const parts: Part[] = [];
function block(
  owner: Owner,
  material: Material,
  center: Point,
  x: number,
  y: number,
  z: number,
  front = false,
) {
  parts.push({ owner, material, front, faces: box(center, x, y, z) });
}
function round(
  owner: Owner,
  material: Material,
  center: Point,
  radius: number,
  length: number,
  axis: "x" | "y" | "z" = "z",
  front = false,
  segments = 20,
  endRadius = radius,
) {
  parts.push({
    owner,
    material,
    front,
    faces: cylinder(center, radius, length, axis, segments, endRadius),
  });
}
function bolts(
  owner: Owner,
  center: Point,
  radius: number,
  axis: "x" | "y",
  front = false,
) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const u = radius * Math.cos(a);
    const v = radius * Math.sin(a);
    round(
      owner,
      "brass",
      add(center, axis === "x" ? [0, u, v] : [u, 0, v]),
      2.5,
      3,
      axis,
      front,
      6,
    );
  }
}

// Granite and steel optical table.
for (const x of [-198, -66, 66, 198]) {
  for (const y of [-153, 153]) {
    round("bench", "rubber", [x, y, -9], 17, 7);
    round("bench", "brass", [x, y, -1], 12, 12);
    block("bench", "steel", [x, y, 9], 36, 32, 9);
  }
}
for (const y of [-145, 145]) block("bench", "steel", [0, y, 15], 442, 25, 16);
for (const x of [-206, -103, 0, 103, 206])
  block("bench", "steel", [x, 0, 14], 22, 323, 14);
block("bench", "granite", [0, 0, 29], 470, 384, 21);
for (const x of [-155, 0, 155]) {
  for (const y of [-94, 94]) block("bench", "granite", [x, y, 41], 150, 181, 4);
}
for (const x of [-220, 220])
  for (const y of [-177, 177]) {
    block("bench", "steel", [x, y, 44], 21, 21, 4);
    round("bench", "brass", [x, y, 47], 3, 2, "z", false, 8);
  }
for (const y of [-172, -146, 151, 173]) {
  for (let x = -206; x <= 206; x += 13)
    round("bench", "steel", [x, y, 43.4], 1.5, 0.6, "z", false, 6);
}
for (const x of [-223, 223]) {
  for (let y = -145; y < 150; y += 12)
    round("bench", "steel", [x, y, 43.4], 1.35, 0.6, "z", false, 6);
}
block("bench", "brass", [141, -181, 44], 113, 4, 2);
for (let i = 0; i < 23; i++)
  block(
    "bench",
    "steel",
    [88 + 4.8 * i, -181, 45.2],
    0.65,
    i % 5 === 0 ? 4 : 2,
    0.4,
  );

// Infrared source, with the warm fin stack facing inward.
block("source", "steel", [-178, 0, 48], 97, 87, 9);
for (const x of [-204, -160]) block("source", "enamel", [x, 0, 60], 19, 56, 24);
round("source", "steel", [-179, 0, 93], 28, 72, "x");
round("source", "enamel", [-215, 0, 93], 28, 13, "x");
round("source", "rubber", [-224, 0, 93], 12, 9, "x");
for (let i = 0; i < 6; i++)
  round("source", "copper", [-200 + i * 8, 0, 93], 34, 2.6, "x", false, 24);
round("source", "brass", [-140, 0, 93], 30, 9, "x");
round("source", "steel", [-134, 0, 93], 23, 5, "x");
round("source", "copper", [-130, 0, 93], 17, 5, "x", false, 24, 12);
round("source", "glass", [-127, 0, 93], 10, 1.5, "x");
bolts("source", [-134, 0, 93], 27, "x");

// Central beamsplitter gantry.
block("splitter", "steel", [0, 0, 49], 73, 71, 10);
for (const n of [-1, 1]) {
  block("splitter", "enamel", [n * 27, n * 27, 84], 13, 13, 65);
  block("splitter", "brass", [n * 27, n * 27, 118], 19, 19, 5);
  for (const offset of [-1, 1])
    round(
      "splitter",
      "steel",
      [n * 27 + offset * 4, n * 27, 121],
      1.7,
      2,
      "z",
      false,
      6,
    );
}
block("plate", "glass", [0, 0, 93], 3, 61, 46);
for (const z of [68, 118]) block("plate", "brass", [0, 0, z], 7, 68, 6, z > 93);
for (const y of [-32, 32]) block("plate", "steel", [0, y, 93], 7, 5, 45, y < 0);
round("splitter", "brass", [0, 0, 55], 9, 12);

// Fixed arm, supported by two transverse channels.
block("fixed", "steel", [0, 139, 48], 90, 86, 9);
for (const x of [-31, 31]) {
  block("fixed", "enamel", [x, 139, 55], 8, 81, 9);
  for (const y of [103, 177])
    round("fixed", "brass", [x, y, 61], 3, 2, "z", false, 8);
}
block("fixed", "steel", [0, 179, 75], 54, 11, 47);
for (const x of [-21, 21]) block("fixed", "enamel", [x, 174, 66], 7, 26, 25);
round("fixed", "enamel", [0, 170, 93], 39, 16, "y");
round("fixed", "brass", [0, 161, 93], 35, 6, "y");
round("fixed", "steel", [0, 157, 93], 29, 4, "y");
round("fixed", "glass", [0, 155, 93], 25, 2, "y");
bolts("fixed", [0, 156, 93], 32, "y");

// Linear stage and moving mirror bridge.
block("shaft", "steel", [141, 0, 48], 164, 88, 8);
for (const y of [-33, 33]) {
  block("shaft", "brass", [134, y, 56], 148, 9, 9);
  block("shaft", "steel", [134, y, 62], 145, 3, 4);
  for (const x of [63, 205]) block("shaft", "enamel", [x, y, 65], 13, 17, 12);
}
for (const x of [77, 109, 146, 182])
  block("shaft", "enamel", [x, 0, 53], 4, 68, 4);
round("shaft", "steel", [140, 0, 60], 4, 140, "x");
for (let i = 0; i < 25; i++)
  round("shaft", "brass", [76 + 5 * i, 0, 60], 4.7, 0.8, "x", false, 10);
block("shaft", "rubber", [216, 0, 68], 20, 48, 34);
round("shaft", "steel", [223, 0, 69], 16, 21, "x");
for (let i = 0; i < 5; i++)
  round("shaft", "enamel", [219 + 3 * i, 0, 69], 17, 1, "x", false, 16);
for (const x of [154, 180])
  for (const y of [-33, 33]) block("slide", "steel", [x, y, 68], 17, 14, 8);
block("slide", "enamel", [167, 0, 74], 31, 81, 8);
for (const y of [-26, 26])
  block("slide", "steel", [176, y, 93], 15, 8, 31, y < 0);
round("slide", "enamel", [173, 0, 93], 35, 18, "x", true);
round("slide", "brass", [162, 0, 93], 32, 6, "x", true);
round("slide", "steel", [158, 0, 93], 26, 4, "x", true);
round("slide", "glass", [155, 0, 93], 23, 2.5, "x", true);
bolts("slide", [158, 0, 93], 29, "x", true);

// Indexed three-window cassette. Rotation is about its horizontal axis.
const wheelHub: Point = [0, -88, 61];
block("detector", "steel", [0, -85, 48], 82, 46, 8);
for (const x of [-27, 27]) block("detector", "enamel", [x, -88, 62], 8, 18, 27);
round("detector", "brass", wheelHub, 11, 18, "y", true);
round("wheel", "steel", wheelHub, 39, 6, "y");
round("wheel", "brass", [0, -92, 61], 35, 2.5, "y");
round("wheel", "steel", [0, -94, 61], 28, 2, "y");
for (let i = 0; i < 6; i++) {
  const a = (i * Math.PI) / 3;
  round(
    "wheel",
    "brass",
    [Math.sin(a) * 34, -96, 61 + Math.cos(a) * 34],
    2.3,
    2,
    "y",
    false,
    6,
  );
}
for (let i = 0; i < 3; i++) {
  const a = (i * 2 * Math.PI) / 3;
  const x = Math.sin(a) * 32;
  const z = 61 + Math.cos(a) * 32;
  round("wheel", "enamel", [x, -96, z], 13, 6, "y");
  round("wheel", "brass", [x, -100, z], 10.5, 2, "y");
  round("wheel", i === 0 ? "rubber" : "glass", [x, -102, z], 7, 2, "y");
}

// Cooled detector and service covers.
block("detector", "steel", [0, -151, 50], 93, 63, 11);
for (const x of [-35, 35])
  block("detector", "brass", [x, -153, 59], 13, 39, 9, true);
block("detector", "enamel", [0, -159, 83], 67, 39, 46, true);
block("detector", "steel", [0, -181, 83], 49, 8, 32, true);
for (let x = -27; x <= 27; x += 6)
  block("detector", "steel", [x, -159, 108], 2.5, 32, 4, true);
round("detector", "steel", [0, -137, 93], 24, 20, "y", true);
round("detector", "brass", [0, -125, 93], 21, 6, "y", true);
round("detector", "steel", [0, -121, 93], 16, 2.6, "y", true);
round("detector", "glass", [0, -119.2, 93], 12, 2, "y", true);
bolts("detector", [0, -121, 93], 18, "y", true);

for (const x of [-1, 1])
  for (const y of [-1, 1]) {
    const center: Point = [x * 133, y * 108, 67];
    block("bench", "steel", [center[0], center[1], 46], 81, 54, 4);
    for (const end of [-1, 1]) {
      block("bench", "brass", [center[0] + end * 34, center[1], 53], 6, 43, 12);
      for (const side of [-1, 1]) {
        round(
          "bench",
          "steel",
          [center[0] + end * 34, center[1] + side * 16, 60],
          2.4,
          3,
          "z",
          false,
          8,
        );
        block(
          "cover",
          "steel",
          add(center, [end * 37, side * 22, -8]),
          6,
          6,
          18,
        );
      }
    }
    for (let i = -3; i <= 3; i++) {
      block(
        "splitter",
        i % 2 ? "brass" : "steel",
        [center[0] + i * 7, center[1], 52],
        5,
        31,
        8,
      );
    }
    block("cover", "enamel", center, 78, 50, 4);
    for (const side of [-1, 1]) {
      block("cover", "enamel", add(center, [0, side * 24, -5]), 74, 2, 9);
      for (let i = -5; i <= 5; i++) {
        block(
          "cover",
          "steel",
          add(center, [i * 4.7, side * 8, 2.2]),
          1.3,
          10,
          0.7,
        );
      }
      for (const end of [-1, 1]) {
        round(
          "cover",
          "brass",
          add(center, [end * 32, side * 17, 2.5]),
          2.15,
          1.5,
          "z",
          false,
          8,
        );
      }
    }
  }

const identity: Transform = (point) => point;

function zRotation(angle: number): Transform {
  return ([x, y, z]) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
    z,
  ];
}

function yRotation(angle: number, hub: Point): Transform {
  return (point) => {
    const [x, y, z] = sub(point, hub);
    return add(hub, [
      x * Math.cos(angle) + z * Math.sin(angle),
      y,
      z * Math.cos(angle) - x * Math.sin(angle),
    ]);
  };
}

type ProjectedFace = {
  id: string;
  points: string;
  shade: string;
  order: number;
  front: boolean;
  opacity: number;
};
function projectPart(
  part: Part,
  index: number,
  position: Transform,
  turn: Transform,
): ProjectedFace[] {
  return part.faces.flatMap(({ vertices, normal }, faceIndex) => {
    const n = turn(normal);
    if (dot(n, near) < 0.016) return [];
    const transformed = vertices.map(position);
    const shade =
      n[2] > 0.92
        ? 4
        : Math.max(0, Math.min(3, Math.floor((dot(n, light) + 1) * 2)));
    return [
      {
        id: index + "-" + faceIndex,
        points: transformed
          .map((p) =>
            project(p)
              .map((v) => v.toFixed(2))
              .join(","),
          )
          .join(" "),
        shade: colors[part.material][shade],
        order:
          dot(mid(transformed), near) - (part.owner === "bench" ? 1000 : 0),
        front: part.front,
        opacity: part.owner === "plate" && part.material === "glass" ? 0.32 : 1,
      },
    ];
  });
}

function isMoving({ owner }: Part) {
  return (
    owner === "slide" ||
    owner === "plate" ||
    owner === "wheel" ||
    owner === "cover"
  );
}

const staticFaces = parts.flatMap((part, index) =>
  isMoving(part) ? [] : projectPart(part, index, identity, identity),
);
const liveParts = parts.flatMap((part, index) =>
  isMoving(part) ? [{ part, index }] : [],
);
function mirrorShift(mirror: number) {
  return mirror * 0.14;
}

const paintOrder = (a: ProjectedFace, b: ProjectedFace) => a.order - b.order;
export function buildFaces(mirror: number, cassette: number, open: number) {
  const live = liveParts.flatMap(({ part, index }) => {
    if (part.owner === "slide") {
      return projectPart(
        part,
        index,
        ([x, y, z]) => [x + mirrorShift(mirror), y, z],
        identity,
      );
    }
    if (part.owner === "plate") {
      const angle = -Math.PI / 4 + open * 0.75;
      const turn = zRotation(angle);
      return projectPart(
        part,
        index,
        (p) => add(turn(p), [0, 0, 29 * open]),
        turn,
      );
    }
    if (part.owner === "wheel") {
      const angle = (-cassette * 2 * Math.PI) / 3;
      return projectPart(
        part,
        index,
        yRotation(angle, wheelHub),
        yRotation(angle, [0, 0, 0]),
      );
    }
    const [x, y] = mid(part.faces.flatMap(({ vertices }) => vertices));
    const pivot: Point = [Math.sign(x) * 133, Math.sign(y) * 108, 67];
    const angle = open * Math.sign(x) * 0.44;
    const tilt = yRotation(angle, pivot);
    return projectPart(
      part,
      index,
      (p) =>
        add(tilt(p), [
          Math.sign(x) * open * 22,
          Math.sign(y) * open * 22,
          open * 58,
        ]),
      yRotation(angle, [0, 0, 0]),
    );
  });

  const back: ProjectedFace[] = [];
  const front: ProjectedFace[] = [];
  for (const face of [...staticFaces, ...live]) {
    (face.front ? front : back).push(face);
  }
  return { back: back.sort(paintOrder), front: front.sort(paintOrder) };
}

export function beamPoints(mirror: number) {
  return [
    [project([-127, 0, 93]), project([0, 0, 93])],
    [project([0, 0, 93]), project([154 + mirrorShift(mirror), 0, 93])],
    [project([0, 0, 93]), project([0, 154, 93])],
    [project([0, 0, 93]), project([0, -119, 93])],
  ] as const;
}
