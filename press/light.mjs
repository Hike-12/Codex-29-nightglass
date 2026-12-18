import { grow, patternSvg, imprintTexture } from "./figure.mjs";

export function discharge({ box, camera, fragment, foot, rise }, layerMaker) {
  const find = (id) => document.getElementById(id);
  const canvas = find("gl");
  const fallback = find("staticLight");
  let seed = 2,
    branches,
    layer,
    latest;
  function init() {
    layer = layerMaker({
      canvas,
      fragment,
      view: [box.w, box.h],
      camera,
      fixed: {
        uLight: document.documentElement.dataset.theme === "light" ? 1 : 0,
      },
      uniforms: ["uRadius", "uReach", "uGap", "uArc", "uExposure", "uSeed"],
    });
    if (layer) {
      const { gl } = layer;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }
    fallback.style.display = layer ? "none" : "";
    prepare();
  }
  function prepare() {
    branches = grow(seed);
    find("crystal").innerHTML = patternSvg(branches);
    if (layer) imprintTexture(layer.gl, branches);
  }
  function draw(s = latest) {
    if (!s) return;
    latest = s;
    // The face-on thumbnail shares the fallback's paths and exposure mask.
    const f = s.reach / 100;
    find("preview").setAttribute("transform", `scale(${f})`);
    find("litArea").setAttribute("r", s.radius / f);
    if (layer) {
      if (!s.exposure) {
        layer.clear();
        return;
      }
      layer.draw(
        {
          uReach: s.reach,
          uRadius: s.radius,
          uGap: s.gap,
          uArc: s.arc,
          uExposure: s.exposure,
          uSeed: seed % 1237,
        },
        s.t,
      );
    } else {
      find("traceScale").setAttribute("transform", `scale(${f})`);
      const [x, y] = foot;
      const length = s.gap * rise;
      const path = [0, 0.13, 0.29, 0.36, 0.51, 0.61, 0.75, 0.89, 1]
        .map(
          (n, i) =>
            (i ? "L" : "M") +
            (x +
              Math.sin(n * Math.PI) *
                Math.cos(34 * n + seed) *
                length *
                0.065) +
            " " +
            (y - n * length),
        )
        .join("");
      find("fork").setAttribute("d", path);
      find("leader").setAttribute("opacity", Math.min(1, s.arc * 1.6));
    }
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    layer = null;
    fallback.style.display = "";
    prepare();
    draw();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    init();
    draw();
  });
  init();
  return {
    draw,
    advance() {
      seed++;
      prepare();
    },
    print(state) {
      const size = state.reach / 100;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240" width="1600" height="1600" role="img" aria-label="Lichtenberg figure from a ${state.target} kilovolt setting">
        <title>Nightglass · Lightning Press · ${state.target} kV · ${state.delivered.toFixed(2)} J released</title>
        <defs><clipPath id="emulsion"><circle r="${state.radius / size}"/></clipPath>
        <filter id="print-halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.25"/></filter></defs>
        <path fill="#040b17" d="M-120 -120H120V120H-120Z"/>
        <circle r="113" stroke="#22394e" fill="#071326" stroke-width=".42"/>
        <g transform="scale(${size})" fill="none" clip-path="url(#emulsion)" stroke-linecap="round" stroke-linejoin="round">
          <g id="print-pattern" stroke="#98eaff">${patternSvg(branches)}</g>
          <use href="#print-pattern" filter="url(#print-halo)" opacity=".8"/>
        </g>
      </svg>`;
    },
  };
}
