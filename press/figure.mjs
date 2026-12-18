// A seeded field of capture sites grows a radial dendrite. A site can attract
// only the nearest tip. Thickness accumulates from leaves to root.
export function grow(seed) {
  let state = (seed + 1) * 723841;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const TAU = Math.PI * 2;
  const root = { x: 0, y: 0, size: 1 };
  const nodes = [root],
    sites = [];
  const step = 1.47,
    capture = 10.8;
  function attach(parent, x, y, a) {
    nodes.push({ parent, x, y, a, size: 1, dx: 0, dy: 0, hits: 0 });
  }
  const arms = 7 + Math.floor(3 * random());
  for (let i = 0; i < arms; i++) {
    const a = (TAU * (i + random() * 0.65)) / arms;
    attach(root, step * Math.cos(a), step * Math.sin(a), a);
  }
  for (let i = 0; i < 3560; i++) {
    const a = TAU * random();
    const lobe =
      Math.sin(a * 5 + seed) +
      0.8 * Math.sin(a * 13 + 0.25 * seed) +
      0.45 * Math.cos(24 * a - seed);
    const r = Math.sqrt(random()) * Math.min(99.5, 83 + 11 * lobe);
    sites.push({ x: r * Math.cos(a), y: r * Math.sin(a) });
  }
  const grid = Array.from({ length: 22 * 22 }, () => []);
  const bucket = (v) => Math.floor(v / capture) + 11;
  let begin = 1;
  for (let pass = 0; pass < 114; pass++) {
    const end = nodes.length;
    for (let i = begin; i < end; i++) {
      const p = nodes[i];
      grid[bucket(p.x) + 22 * bucket(p.y)].push(p);
    }
    for (let i = sites.length - 1; i >= 0; i--) {
      const site = sites[i],
        cx = bucket(site.x),
        cy = bucket(site.y);
      let owner = null,
        dist = capture * capture;
      for (let v = cy - 1; v <= cy + 1; v++)
        for (let u = cx - 1; u <= cx + 1; u++) {
          for (const q of grid[u + 22 * v]) {
            const d = (site.x - q.x) ** 2 + (site.y - q.y) ** 2;
            if (d < dist) {
              dist = d;
              owner = q;
            }
          }
        }
      if (!owner) continue;
      if (dist < 2.47 * 2.47) {
        sites[i] = sites[sites.length - 1];
        sites.pop();
        continue;
      }
      const distance = Math.sqrt(dist);
      owner.dx += (site.x - owner.x) / distance;
      owner.dy += (site.y - owner.y) / distance;
      owner.hits++;
    }
    for (let i = 1; i < end; i++) {
      const n = nodes[i];
      if (!n.hits) continue;
      // Directional memory favours long stems. Daughter twigs are free to turn.
      const inertia = n.branched ? 0.16 : 0.4;
      const phi = Math.atan2(
        n.dy / n.hits + inertia * Math.sin(n.a),
        n.dx / n.hits + inertia * Math.cos(n.a),
      );
      const a = phi + (random() - 0.5) * 1.23;
      const x = n.x + step * Math.cos(a),
        y = n.y + step * Math.sin(a);
      if (x * x + y * y < 10000) attach(n, x, y, a);
      n.branched = true;
      n.dx = n.dy = n.hits = 0;
    }
    if (nodes.length === end) break;
    begin = end;
  }
  const widths = [0.22, 0.38, 0.6, 0.93, 1.27, 1.73];
  const paths = widths.map(() => []);
  const coord = (v) => (Math.round(v * 100) / 100).toString();
  for (let i = nodes.length - 1; i > 0; i--) {
    const node = nodes[i];
    const { x, y, size, parent } = node;
    const kink = (random() - 0.5) * 0.68;
    const mx = (x + parent.x) / 2 + (y - parent.y) * kink;
    const my = (y + parent.y) / 2 - (x - parent.x) * kink;
    const bucket =
      size > 235
        ? 5
        : size > 92
          ? 4
          : size > 36
            ? 3
            : size > 8
              ? 2
              : size > 2
                ? 1
                : 0;
    paths[bucket].push(
      `M${coord(parent.x)} ${coord(parent.y)}L${coord(mx)} ${coord(my)} ${coord(x)} ${coord(y)}`,
    );
    parent.size += size;
  }
  return widths.map((width, i) => ({ width, d: paths[i].join("") }));
}

export function patternSvg(branches) {
  return branches
    .map(({ d, width }) => `<path d="${d}" stroke-width="${width}"/>`)
    .join("");
}

export function imprintTexture(gl, branches) {
  const w = 1024;
  function page() {
    const c = document.createElement("canvas");
    c.width = c.height = w;
    return c.getContext("2d");
  }
  const composite = page(),
    pen = page();
  composite.fillStyle = "#000";
  composite.fillRect(0, 0, w, w);
  composite.globalCompositeOperation = "lighter";
  pen.translate(w / 2, w / 2);
  pen.scale(w / 220, w / 220);
  pen.lineCap = pen.lineJoin = "round";
  const strokes = branches.map(({ width, d }) => ({
    width,
    line: new Path2D(d),
  }));
  for (const [ink, blur, size] of [
    ["red", 0.35, 1],
    ["lime", 4, 1.65],
    ["blue", 20, 2.15],
  ]) {
    pen.clearRect(-110, -110, 220, 220);
    pen.strokeStyle = ink;
    for (const { width, line } of strokes) {
      pen.lineWidth = width * size;
      pen.stroke(line);
    }
    composite.filter = `blur(${blur}px)`;
    composite.drawImage(pen.canvas, 0, 0);
  }
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    composite.canvas,
  );
  gl.generateMipmap(gl.TEXTURE_2D);
}
