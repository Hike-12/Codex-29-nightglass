import { K } from "./kit.mjs";
import { P, W, H } from "./solids.mjs";

const icons = {
  guide:
    "M12 5v15M2.5 4.5q4.75-2.6 9.5.5 4.75-3.1 9.5-.5v15q-4.75-2.6-9.5.5-4.75-3.1-9.5-.5z",
  expand: "M3.5 9V3.5H9m6 0h5.5V9M3.5 15v5.5H9m6 0h5.5V15",
  contract: "M9 3.5V9H3.5m17 0H15V3.5M9 20.5V15H3.5m17 0H15v5.5",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  cross: "M6 6l12 12M6 18 18 6",
  fit: "M3 9V5h4M17 5h4v4M3 15v4h4M17 19h4v-4M8 9h8v6H8z",
  open: "M5 19 19 5M6 5h13v13",
  fire: "M14.6 1.8 4 13.7h7l-1.5 8.5L20 10.1h-7z",
  play: "M7 4.8 19 12 7 19.2z",
  pause: "M7.7 5v14M16.3 5v14",
  rewind: "M4 5v14M19 5 8 12l11 7z",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
};
export const icon = (name) =>
  `<svg class="icon i-${name}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const mark = `<svg class="mark" width="24" height="24" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
  <circle r="10.5"/>${Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${i * 60})" d="M-2.3-4H9.7"/>`).join("")}</svg>`;
function tool(id, label, symbol) {
  return `<button type="button" class="tool" id="${id}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
}
const plane = (art, name) =>
  `<svg class="iso-svg ${name}" aria-hidden="true" viewBox="0 0 ${W} ${H}">${art}</svg>`;

export function panel(items, box) {
  const split = items.findIndex((i) => i.marker === "glass") + 1;
  if (!split) throw new Error("Missing glass");
  const segments = items.map((i) => i.svg);
  // Keep large immobile runs on cached layers. The original painter order
  // is unchanged even where the nose casting hides the active piston.
  const front = [];
  let band = [],
    isLive = false;
  function flush() {
    if (band.length)
      front.push(plane(band.join(""), isLive ? "moving" : "fixed"));
    band = [];
  }
  for (const item of items.slice(split)) {
    const live = item.move.some((v) => v !== 0) || item.name.endsWith(".lens");
    if (live !== isLive) {
      flush();
      isLive = live;
    }
    band.push(item.svg);
  }
  flush();
  const plate = K.topMatrix([0, 17], 46, P);
  const shadow = `<defs>
    <filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>
    <filter id="haze" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.3"/></filter>
    <clipPath id="growth"><circle id="litArea" r="0"/></clipPath>
    </defs><g transform="${K.topMatrix([0, 0], -47, P)}" fill="#000">
    <rect x="-295" y="-152" width="590" height="304" rx="36" opacity=".7" filter="url(#soft)"/>
    </g>`;
  const fallback = `<g id="staticLight" fill="none">
    <g transform="${plate}">
      <g id="traceScale" clip-path="url(#growth)">
        <g id="crystal" stroke="#acf5ff" stroke-linecap="round" stroke-linejoin="round"></g>
        <use href="#crystal" filter="url(#haze)" stroke-width="3"/>
      </g>
    </g>
    <g id="leader" stroke-linejoin="round">
      <path id="fork" stroke="#e1fdff" stroke-width="2.15"/>
      <use href="#fork" stroke-width="6" filter="url(#haze)"/>
    </g></g>`;
  return `<main class="iso-plate">
    <header class="mast">
      <div class="brand">${mark}Nightglass</div>
      <nav aria-label="Exhibit">
        <button id="cut" aria-pressed="false" aria-keyshortcuts="C" type="button">Cutaway<span class="switch"></span></button>
        <button type="button" id="guide" aria-label="Field guide" title="Field guide">${icon("guide")}<span>Field guide</span></button>
        ${tool("full", "Enter full screen", "expand")}
      </nav>
    </header>
    <section class="workspace" aria-label="Interactive machine">
      <div id="stage" tabindex="0" role="group" aria-label="Lightning Press. Drag to pan when magnified. Plus and minus adjust zoom. Zero fits the machine.">
        <div id="world" role="img" aria-label="Two porcelain capacitor stacks and braided high-voltage leads flank a telescoping electrode over a glass recording plate.">
          ${plane(shadow + segments.slice(0, split).join("") + fallback, "back")}
          <canvas id="gl" aria-hidden="true" style="left:${(box.x / W) * 100}%;top:${(box.y / H) * 100}%;width:${(box.w / W) * 100}%;height:${(box.h / H) * 100}%"></canvas>
          ${front.join("")}
        </div>
      </div>
      <div class="caption">
        <div class="title">
          <h1>Lightning <em>Press</em></h1>
          <p>A single spark draws a branching pattern on glass.</p>
        </div>
        <dl id="telemetry" data-readout>
          <div><dt>Bank voltage</dt><dd><span id="volts"></span> <small>kV</small></dd></div>
          <div><dt>Stored energy</dt><dd><span id="joules"></span> <small>J</small></dd></div>
          <div><dt>Tip gap</dt><dd><span id="distance"></span> <small>mm</small></dd></div>
        </dl>
        <div id="scope">
          <label for="pulse">Pulse current</label>
          <div class="trace">
            <svg viewBox="0 0 182 60" aria-hidden="true" preserveAspectRatio="none">
              <defs>
                <pattern id="axis" patternUnits="userSpaceOnUse" width="26" height="15">
                  <path d="M26 0H0V15" fill="none" stroke="#394653" stroke-width=".85"/>
                </pattern>
                <clipPath id="sample"><rect id="visited" y="-1" height="62" width="0"/></clipPath>
              </defs>
              <rect width="182" height="60" fill="url(#axis)" stroke="#394653" stroke-width=".7"/>
              <path id="curve" fill="none" stroke="#546574" stroke-width="1.35"/>
              <path id="recorded" clip-path="url(#sample)" fill="none" stroke="currentColor" stroke-width="1.65"/>
              <g id="probe"><path d="M0 0V60" stroke="currentColor" stroke-width="1" opacity=".6"/><circle id="bead" r="3.4" fill="currentColor"/></g>
            </svg>
            <input type="range" id="pulse" min="0" max="350" step="1" title="Scrub the discharge in microseconds" aria-label="Discharge time in microseconds"/>
          </div>
          <output for="pulse"><span id="amperes"></span><span id="micros"></span></output>
        </div>
        <button id="print" type="button" aria-label="View print">
          <svg viewBox="-110 -110 220 220" width="52" height="52" aria-hidden="true">
            <filter id="ink"><feComponentTransfer><feFuncA type="linear" slope="3"/></feComponentTransfer></filter>
            <g id="preview" clip-path="url(#growth)" filter="url(#ink)"><use href="#crystal"/></g>
          </svg>
          <span>View print${icon("open")}<small id="released"></small></span>
        </button>
      </div>
      <div class="magnify">
        ${tool("out", "Zoom out", "minus")}
        <button id="fit" aria-label="Fit machine" title="Fit machine"><span id="zoom">100%</span>${icon("fit")}</button>
        ${tool("in", "Zoom in", "plus")}
      </div>
    </section>
    <section class="controls" aria-label="Press controls">
      <div class="supply field">
        <label for="supply">Firing voltage <output id="setting" for="supply"></output></label>
        <input id="supply" type="range" min="50" max="120" step="1" value="96" aria-label="Firing voltage in kilovolts"/>
      </div>
      <div class="transport">
        ${tool("reset", "Return to ready", "rewind")}
        <button type="button" id="play" aria-label="Play cycle">${icon("play")}${icon("pause")}</button>
      </div>
      <div class="timeline field">
        <label for="time"><span id="phase"></span><output id="clock" for="time"></output></label>
        <div class="rail">
          <input id="time" type="range" min="0" max="7.3" step=".001" value="2.82" aria-label="Cycle position"/>
          <span class="ticks" aria-hidden="true"></span>
        </div>
      </div>
      <button id="fire" type="button" aria-keyshortcuts="Space">${icon("fire")}Fire pulse<kbd>Space</kbd></button>
    </section>
  </main>
  <dialog id="help" aria-labelledby="guide-title">
    <div class="dialogtitle"><span class="micro">Field guide</span>${tool("closeGuide", "Close field guide", "cross")}</div>
    <article>
      <h2 id="guide-title">Lightning Press</h2>
      <p>This imaginary press prints with electricity. A discharge spreads across phosphor-coated glass, leaving a trace called a <em>Lichtenberg figure</em>.</p>
      <ol>
        <li><strong>Charge</strong><p>Set 50–120 kV. Two shoes lock the rim while two 2 nF banks charge in parallel through 90 MΩ. The needles show voltage and stored energy, ½ CV².</p></li>
        <li><strong>Lower</strong><p>Drag the silver crosshead to move the tip by hand. It stops at 0.5 mm per kilovolt. Open the cutaway to watch both copper bridges close.</p></li>
        <li><strong>Discharge</strong><p>The 12.5 kΩ equivalent load drains the bank. The replay stretches 350 µs to 3.5 seconds. Drag across the current trace for fine control. Each division spans 50 µs and 2.5 A.</p></li>
        <li><strong>Retract</strong><p>The contacts part, the electrode lifts and the phosphor holds the image. Open the print to inspect or save it.</p></li>
      </ol>
      <p class="fine">The circuit uses ideal RC curves. The gap and the branching pattern are illustrative. Adjusting the voltage replays the same pattern at a new setting.</p>
      <p class="shortcuts"><kbd>Space</kbd> Fire <kbd>K</kbd> Play or pause <kbd>C</kbd> Cutaway <kbd>0</kbd> Fit</p>
    </article>
  </dialog>
  <dialog id="photo" aria-labelledby="print-title">
    <div class="dialogtitle"><h2 id="print-title">Plate imprint</h2>${tool("closePrint", "Close print", "cross")}</div>
    <div id="proof"></div>
    <div class="printbar"><span id="details"></span><button id="save" type="button">${icon("download")}Save SVG</button></div>
  </dialog>`;
}
