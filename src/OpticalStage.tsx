import { memo, useEffect, useMemo, useRef, useState } from "react";
import { beamPoints, buildFaces, view } from "./geometry";

const vertexShader = `
attribute vec2 aPosition;
varying vec2 uv;
void main() {
  uv = (aPosition + 1.0) * 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const fragmentShader = `
precision mediump float;
varying vec2 uv;
uniform vec4 uBeams[4];
uniform float uPower;
uniform float uOpen;
uniform float uPhase;

vec2 strand(vec2 p, vec4 beam, float width, float phase) {
  vec2 axis = beam.zw - beam.xy;
  float along = dot(p - beam.xy, axis) / dot(axis, axis);
  vec2 nearest = beam.xy + axis * clamp(along, 0.0, 1.0);
  float d = length(p - nearest);
  float envelope = smoothstep(-0.015, 0.035, along) * (1.0 - smoothstep(0.93, 1.012, along));
  float pulse = 0.82 + 0.18 * cos(23.0 * along - phase);
  return vec2(exp(-d*d/(width*width)), exp(-d*d/84.0)) * envelope * pulse;
}

void main() {
  vec2 p = vec2(uv.x, 1.0 - uv.y) * vec2(900.0, 525.0);
  vec2 incoming = strand(p, uBeams[0], 1.8, uPhase);
  vec2 split = strand(p, uBeams[1], 1.15, uPhase) + strand(p, uBeams[2], 1.15, uPhase);
  vec2 reading = strand(p, uBeams[3], 1.8, uPhase) * sqrt(max(0.0, uPower));
  vec2 beam = (incoming + (0.68 * split + reading) * (1.0 - uOpen));
  float alpha = clamp(0.83 * beam.x + 0.25 * beam.y, 0.0, 1.0);
  vec3 pigment = mix(vec3(0.47, 0.68, 0.10), vec3(0.93, 0.98, 0.70), clamp(beam.x, 0.0, 1.0));
  gl_FragColor = vec4(pigment, alpha);
}`;

type Optics = { mirror: number; power: number; open: number; phase: number };

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createOptics(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  if (!program || !vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  const buffer = gl.createBuffer();
  const position = gl.getAttribLocation(program, "aPosition");
  const beams = gl.getUniformLocation(program, "uBeams[0]");
  const power = gl.getUniformLocation(program, "uPower");
  const open = gl.getUniformLocation(program, "uOpen");
  const phase = gl.getUniformLocation(program, "uPhase");
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.useProgram(program);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  return {
    draw(state: Optics) {
      const scale = Math.min(window.devicePixelRatio, 1.5);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform4fv(beams, beamPoints(state.mirror).flat(2));
      gl.uniform1f(power, state.power);
      gl.uniform1f(open, state.open);
      gl.uniform1f(phase, state.phase);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    cleanup() {
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}

function BeamLayer(props: Optics) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createOptics>>(null);
  const current = useRef(props);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    function setup() {
      if (!element) return;
      renderer.current = createOptics(element);
      renderer.current?.draw(current.current);
      setReady(Boolean(renderer.current));
    }
    function lost(event: Event) {
      event.preventDefault();
      renderer.current = null;
      setReady(false);
    }
    setup();
    const observer = new ResizeObserver(() =>
      renderer.current?.draw(current.current),
    );
    observer.observe(element);
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", setup);
    return () => {
      observer.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", setup);
      renderer.current?.cleanup();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    current.current = props;
    renderer.current?.draw(props);
  }, [props]);

  return (
    <>
      <canvas className="optical-layer" ref={canvas} aria-hidden="true" />
      {!ready && (
        <svg className="optical-layer" viewBox="0 0 900 525" aria-hidden="true">
          {beamPoints(props.mirror).map(([[x1, y1], [x2, y2]], index) => (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#d7ee79"
              strokeWidth="2.5"
              opacity={
                index === 0
                  ? 0.9
                  : (1 - props.open) * (index === 3 ? props.power : 0.65)
              }
            />
          ))}
        </svg>
      )}
    </>
  );
}

function Faces({ faces }: { faces: ReturnType<typeof buildFaces>["back"] }) {
  return (
    <>
      {faces.map((face) => (
        <polygon
          key={face.id}
          points={face.points}
          fill={face.shade}
          stroke={face.shade}
          strokeWidth="0.42"
          strokeLinejoin="round"
          opacity={face.opacity}
        />
      ))}
    </>
  );
}

type StageProps = Optics & { cassette: number; visible: boolean };

export const OpticalStage = memo(
  function OpticalStage({ mirror, power, open, phase, cassette }: StageProps) {
    const { back, front } = useMemo(
      () => buildFaces(mirror, cassette, open),
      [mirror, cassette, open],
    );
    const viewBox = `0 0 ${view.width} ${view.height}`;
    return (
      <div
        className="machine-art"
        role="img"
        aria-label="Cutaway of the Nightglass spectrometer. Light from the copper source splits into two perpendicular paths, reflects from a moving and a fixed mirror, and rejoins at the detector."
      >
        <svg className="optical-layer" viewBox={viewBox} aria-hidden="true">
          <defs>
            <radialGradient id="floor-shadow">
              <stop stopColor="#504737" stopOpacity=".34" />
              <stop offset=".68" stopColor="#504737" stopOpacity=".14" />
              <stop offset="1" stopColor="#504737" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            cx="463"
            cy="399"
            rx="404"
            ry="112"
            fill="url(#floor-shadow)"
          />
          <Faces faces={back} />
        </svg>
        <BeamLayer mirror={mirror} power={power} open={open} phase={phase} />
        <svg className="optical-layer" viewBox={viewBox} aria-hidden="true">
          <Faces faces={front} />
        </svg>
      </div>
    );
  },
  (previous, next) =>
    (!previous.visible && !next.visible) ||
    (previous.visible === next.visible &&
      previous.mirror === next.mirror &&
      previous.power === next.power &&
      previous.open === next.open &&
      previous.phase === next.phase &&
      previous.cassette === next.cassette),
);
