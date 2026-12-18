import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Aperture,
  ArrowDown,
  ArrowDownRight,
  Box,
  Crosshair,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { OpticalStage } from "./OpticalStage";
import {
  band,
  binSpacing,
  cells,
  count,
  data,
  opdStep,
  sourceTemperature,
  travel,
} from "./model";
import "./style.css";

const lastMirror = travel - opdStep / 2;
const defaultRun = { status: "ready" as const, progress: 0, mirror: 0 };
type Run = {
  status: "ready" | "running" | "paused" | "complete";
  progress: number;
  mirror: number;
};
type Trace = "signal" | "spectrum";

function usePreference(query: string) {
  const [matches, setMatches] = useState(
    () => window.matchMedia(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const change = () => setMatches(media.matches);
    media.addEventListener("change", change);
    change();
    return () => media.removeEventListener("change", change);
  }, [query]);
  return matches;
}

function Plot({
  trace,
  cell,
  run,
  seated,
}: {
  trace: Trace;
  cell: number;
  run: Run;
  seated: boolean;
}) {
  const x0 = 33;
  const y0 = 9;
  const width = 275;
  const height = 79;
  const scan = data[cell];
  const signal = trace === "signal";
  const acquired = run.status === "running" || run.status === "paused";
  const length = acquired
    ? Math.max(1, Math.ceil(run.progress * count))
    : count;
  const plot = signal
    ? scan.signal
        .slice(0, length)
        .map((value, index) => [index / (count - 1), value])
    : scan.spectrum
        .map(({ transmission, wavenumber }) => [
          (band[1] - wavenumber) / (band[1] - band[0]),
          Math.min(1, transmission),
        ])
        .reverse();
  const path = plot
    .map(
      ([x, y], index) =>
        `${index === 0 ? "M" : "L"}${(x0 + x * width).toFixed(2)},${(y0 + (1 - y) * height).toFixed(2)}`,
    )
    .join(" ");
  const cursor = x0 + ((run.mirror + travel) / (lastMirror + travel)) * width;
  const power = scan.detector(run.mirror);
  const axis = signal ? ["−256", "0", "+256"] : ["4000", "2325", "650"];
  const caption = signal ? "Optical path difference (µm)" : "Wavenumber (cm⁻¹)";

  return (
    <figure className="trace">
      <svg
        viewBox="0 0 315 113"
        role="img"
        aria-label={
          signal
            ? "Interferogram of normalized detector power versus optical path difference"
            : "Fourier-transform spectrum of transmission versus wavenumber"
        }
      >
        {[0, 0.5, 1].map((mark) => (
          <g key={mark}>
            <path
              d={`M${x0} ${y0 + height * mark}h${width}`}
              className="plot-grid"
            />
            <text x="26" y={y0 + height * mark + 3} textAnchor="end">
              {100 * (1 - mark)}
            </text>
          </g>
        ))}
        {axis.map((label, index) => (
          <g key={label}>
            <path
              d={`M${x0 + (index * width) / 2} ${y0}v${height}`}
              className="plot-grid"
            />
            <text
              x={x0 + (index * width) / 2}
              y={106}
              textAnchor={(["start", "middle", "end"] as const)[index]}
            >
              {label}
            </text>
          </g>
        ))}
        <path d={path} className="plot-line" />
        {signal && seated && (
          <>
            <path d={`M${cursor} ${y0}v${height}`} className="plot-cursor" />
            <circle
              cx={cursor}
              cy={y0 + height * (1 - power)}
              r="2.6"
              fill="var(--signal)"
            />
          </>
        )}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function App() {
  const [run, setRun] = useState<Run>(defaultRun);
  const [cell, setCell] = useState(0);
  const [trace, setTrace] = useState<Trace>("signal");
  const [inspection, setInspection] = useState(false);
  const [pose, setPose] = useState({ open: 0, cassette: 0 });
  const poseRef = useRef(pose);
  const [visible, setVisible] = useState(true);
  const reduced = usePreference("(prefers-reduced-motion: reduce)");
  const stage = useRef<HTMLElement>(null);
  const scanClock = useRef(0);
  const moving = run.status === "running";
  const seated = pose.open < 0.002 && Math.abs(pose.cassette - cell) < 0.002;
  const power = seated ? data[cell].detector(run.mirror) : 0;

  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = inspection ? 1 : 0;
    if (reduced || !visible) {
      poseRef.current = { open: target, cassette: cell };
      setPose(poseRef.current);
      return;
    }
    if (poseRef.current.open === target && poseRef.current.cassette === cell)
      return;
    let frame = 0;
    let previous = 0;
    function update(now: number) {
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 1 / 60;
      previous = now;
      const follow = (from: number, to: number) =>
        Math.abs(to - from) < 0.002
          ? to
          : from + (to - from) * (1 - Math.exp(-dt / 0.12));
      const open = follow(poseRef.current.open, target);
      const cassette = follow(poseRef.current.cassette, cell);
      poseRef.current = { open, cassette };
      setPose(poseRef.current);
      if (open !== target || cassette !== cell)
        frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [cell, inspection, reduced, visible]);

  useEffect(() => {
    if (!moving || !seated) return;
    let frame = 0;
    let previous = 0;
    function step(now: number) {
      if (reduced) {
        scanClock.current = 1;
      } else if (previous) {
        scanClock.current = Math.min(
          1,
          scanClock.current + Math.min(0.05, (now - previous) / 1000) / 7,
        );
      }
      previous = now;
      const progress = scanClock.current;
      const mirror = -travel + (lastMirror + travel) * progress;
      setRun({
        mirror,
        progress,
        status: progress === 1 ? "complete" : "running",
      });
      if (progress === 1) setTrace("spectrum");
      else frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [moving, reduced, seated]);

  function toggleInspection() {
    if (!inspection && moving) setRun({ ...run, status: "paused" });
    setInspection(!inspection);
  }

  function toggleScan() {
    if (moving) {
      setRun({ ...run, status: "paused" });
      return;
    }
    setInspection(false);
    setTrace("signal");
    if (run.status === "paused") setRun({ ...run, status: "running" });
    else {
      scanClock.current = 0;
      setRun({ mirror: -travel, status: "running", progress: 0 });
    }
  }

  function reset() {
    setRun(defaultRun);
    setTrace("signal");
    setCell(0);
    setInspection(false);
    scanClock.current = 0;
  }

  function selectCell(index: number) {
    setCell(index);
    setRun((last) => ({ ...defaultRun, mirror: last.mirror }));
    scanClock.current = 0;
  }

  const scanText = inspection
    ? "Service view"
    : {
        ready: "Ready",
        running: seated ? "Acquiring" : "Aligning",
        paused: "Paused",
        complete: "Scan complete",
      }[run.status];
  const scanButton = {
    ready: "Run scan",
    running: "Pause scan",
    paused: "Resume scan",
    complete: "Run again",
  }[run.status];

  return (
    <div className="site">
      <header className="masthead page-width">
        <a className="wordmark" href="#top">
          <Aperture size={21} strokeWidth={1.8} /> NIGHTGLASS
        </a>
        <nav aria-label="Exhibit">
          <a href="#instrument">Instrument</a>
          <a href="#principle">
            How it works <ArrowDownRight size={14} />
          </a>
        </nav>
      </header>

      <main className="page-width" id="top">
        <section className="intro" aria-labelledby="title">
          <div>
            <p className="eyebrow">
              <span /> Fourier-transform infrared spectrometry
            </p>
            <h1 id="title">
              The Spectrum <em>Engine</em>
            </h1>
          </div>
          <p className="intro-copy">
            Move a mirror by a fraction of a millimetre. See how Nightglass
            reads the invisible spectrum from one detector.
          </p>
        </section>

        <section
          id="instrument"
          className="exhibit"
          aria-label="Interactive Nightglass instrument"
        >
          <figure className="instrument" ref={stage}>
            <div className="stage-top">
              <span>
                <Crosshair size={15} /> Optical bench
              </span>
              <button
                className="inspect-button"
                type="button"
                onClick={toggleInspection}
                aria-pressed={inspection}
              >
                {inspection ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                {inspection ? "Reassemble" : "Inspect assembly"}
              </button>
            </div>
            <OpticalStage
              mirror={run.mirror}
              open={pose.open}
              cassette={pose.cassette}
              phase={run.progress * 20}
              power={power}
              visible={visible}
            />
            <figcaption className="stage-caption">
              <span>
                <i /> Infrared path shown in green
              </span>
              <span>
                {inspection ? "Exploded view" : "Mirror travel exaggerated"}
              </span>
            </figcaption>
          </figure>

          <aside className="console" aria-labelledby="console-title">
            <header className="console-header">
              <h2 id="console-title">Scan controller</h2>
              <span className="status" role="status">
                <i /> {scanText}
              </span>
            </header>
            <div className="readouts">
              <div>
                <span>Mirror position</span>
                <strong>
                  {run.mirror.toFixed(1)}
                  <small> µm</small>
                </strong>
              </div>
              <div>
                <span>Detector power</span>
                <strong>
                  {(power * 100).toFixed(1)}
                  <small> %</small>
                </strong>
              </div>
            </div>

            <div className="plot-actions" role="group" aria-label="Plot view">
              <button
                type="button"
                aria-pressed={trace === "signal"}
                onClick={() => setTrace("signal")}
              >
                Interferogram
              </button>
              <button
                type="button"
                aria-pressed={trace === "spectrum"}
                onClick={() => setTrace("spectrum")}
                disabled={moving || run.status === "paused"}
              >
                Spectrum
              </button>
            </div>
            <Plot trace={trace} run={run} cell={cell} seated={seated} />
            <label className="range-label" htmlFor="mirror">
              <span>Mirror travel</span>
              <span>±{travel} µm</span>
            </label>
            <input
              id="mirror"
              type="range"
              min={-travel}
              max={lastMirror}
              step={opdStep / 2}
              value={run.mirror}
              aria-valuetext={`${run.mirror.toFixed(1)} micrometres`}
              onChange={(event) => {
                setRun({ ...defaultRun, mirror: Number(event.target.value) });
                scanClock.current = 0;
              }}
            />

            <label className="cell-label" htmlFor="cell">
              Reference cell
            </label>
            <select
              id="cell"
              value={cell}
              onChange={(event) => selectCell(Number(event.target.value))}
            >
              {cells.map((item, index) => (
                <option key={item.id} value={index}>
                  {item.name}
                </option>
              ))}
            </select>
            <div className="controls">
              <button
                className="scan-button"
                type="button"
                onClick={toggleScan}
              >
                {moving ? <Pause size={17} /> : <Play size={17} />}
                {scanButton}
              </button>
              <button
                className="reset-button"
                aria-label="Reset instrument"
                title="Reset instrument"
                type="button"
                onClick={reset}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </aside>
        </section>

        <section
          id="principle"
          className="principle"
          aria-labelledby="principle-title"
        >
          <div>
            <p className="eyebrow">
              <Box size={15} /> Operating principle
            </p>
            <h2 id="principle-title">
              Read the light
              <br />
              by delaying it.
            </h2>
          </div>
          <ol className="steps">
            <li>
              <strong>Split the beam</strong>
              <p>
                A {sourceTemperature} K source sends infrared into two
                perpendicular arms of equal length at the zero position.
              </p>
            </li>
            <li>
              <strong>Move one mirror</strong>
              <p>
                Light travels to the mirror and back. A 1 µm move adds 2 µm of
                optical path difference.
              </p>
            </li>
            <li>
              <strong>Recover the spectrum</strong>
              <p>
                The Fourier transform separates the detector signal into
                wavelength contributions. The scan samples every {opdStep} µm of
                path difference and yields {binSpacing.toFixed(1)} cm⁻¹ bins.
              </p>
            </li>
          </ol>
        </section>
      </main>
      <footer className="page-width footer">
        <span>Nightglass · Interactive optics exhibit</span>
        <a href="#top">
          Back to instrument <ArrowDown size={14} />
        </a>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
