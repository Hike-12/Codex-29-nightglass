import { pressModel } from "./model.mjs";
import { discharge } from "./light.mjs";
import { microscope } from "./camera.mjs";

export function mount(config, layerMaker) {
  const byID = (id) => document.getElementById(id);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const model = pressModel();
  const glow = discharge(config, layerMaker);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rods = all("[data-drive]").map((group) => ({
    group,
    hold: group.querySelector("[data-hold]"),
    name: group.dataset.drive,
    vector: group.dataset.vector.split(",").map(Number),
    fraction: -1,
  }));
  const [supply, timeline, play, cut, full, help, photo] = [
    "supply",
    "time",
    "play",
    "cut",
    "full",
    "help",
    "photo",
  ].map(byID);
  const voltage = document.querySelector("[data-needle=voltage]");
  const energy = document.querySelector("[data-needle=energy]");
  const pulse = byID("pulse");
  const pulseTime = (us) =>
    model.strike + ((model.open - model.strike) * us) / 350;
  function trace(s) {
    if (pulse.dataset.kv !== String(s.target)) {
      const d = Array.from({ length: 183 }, (_, x) => {
        const amp = model.at(pulseTime((350 * x) / 182), s.target).current;
        return (x ? "L" : "M") + x + " " + (60 - amp * 6).toFixed(3);
      }).join("");
      attr(byID("curve"), "d", d);
      attr(byID("recorded"), "d", d);
      pulse.dataset.kv = s.target;
    }
    const micro = s.elapsed * 1e6;
    const x = (micro * 182) / 350;
    attr(byID("visited"), "width", x);
    attr(byID("probe"), "transform", `translate(${x} 0)`);
    attr(byID("probe"), "opacity", s.t >= model.strike ? 1 : 0);
    attr(byID("bead"), "cy", 60 - s.current * 6);
    value("amperes", s.current.toFixed(2) + " A");
    value("micros", Math.round(micro) + " µs");
    pulse.value = micro;
    attr(
      pulse,
      "aria-valuetext",
      Math.round(micro) + " microseconds, " + s.current.toFixed(2) + " amperes",
    );
  }
  let t = model.held,
    live = false,
    visible = true,
    frame = 0,
    last = 0,
    resetting = null,
    state,
    svg = "";
  const attr = (element, key, value) =>
    element.setAttribute(key, String(value));
  function value(id, v) {
    const el = byID(id);
    if (el.textContent !== v) el.textContent = v;
  }
  function describe(button, title) {
    attr(button, "title", title);
    attr(button, "aria-label", title);
  }
  function fill(range) {
    const percent =
      (100 * (Number(range.value) - Number(range.min))) /
      (Number(range.max) - Number(range.min));
    range.style.setProperty("--progress", percent + "%");
  }
  function render() {
    const s = (state = model.at(t, Number(supply.value)));
    trace(s);
    for (const rod of rods) {
      const { group, name, hold, vector } = rod;
      const fraction = s[name];
      if (rod.fraction === fraction) continue;
      rod.fraction = fraction;
      const dx = vector[0] * fraction,
        dy = vector[1] * fraction;
      attr(group, "transform", `translate(${dx} ${dy})`);
      if (hold) attr(hold, "transform", `translate(${-dx} ${-dy})`);
    }
    attr(voltage, "transform", `rotate(${-108 + (216 * s.v) / 120000})`);
    attr(energy, "transform", `rotate(${-108 + (216 * s.energy) / 30})`);
    value("volts", (s.v / 1000).toFixed(1));
    value("joules", s.energy.toFixed(2));
    value("distance", s.gap.toFixed(1));
    value("setting", s.target + " kV");
    value(
      "released",
      s.exposure ? s.delivered.toFixed(2) + " J released" : "No exposure",
    );
    value(
      "phase",
      resetting
        ? "Rearming"
        : s.phase === "Discharging" && !live
          ? "Pulse held"
          : s.phase,
    );
    value("clock", s.t.toFixed(2) + " / " + model.end.toFixed(2) + " s");
    attr(supply, "aria-valuetext", s.target + " kilovolts");
    attr(timeline, "aria-valuetext", s.t.toFixed(2) + " seconds, " + s.phase);
    timeline.value = s.t;
    fill(timeline);
    fill(supply);
    play.toggleAttribute("data-playing", live);
    describe(
      play,
      calm.matches
        ? "Advance one phase"
        : live
          ? "Pause cycle"
          : s.t === model.end
            ? "Replay cycle"
            : "Play cycle",
    );
    byID("reset").disabled = !t && !live;
    byID("print").disabled = s.exposure <= 0;
    glow.draw(s);
  }
  const onScreen = () =>
    visible && !document.hidden && !help.open && !photo.open;
  function wake() {
    // A full-page capture can leave the observer reporting the temporary
    // capture viewport. Recheck on explicit playback before waiting for it.
    if (live && !visible && !document.hidden) {
      const bounds = byID("stage").getBoundingClientRect();
      visible =
        bounds.bottom > 0 &&
        bounds.top < innerHeight &&
        bounds.right > 0 &&
        bounds.left < innerWidth;
    }
    if (!frame && live && onScreen() && !calm.matches)
      frame = requestAnimationFrame(loop);
  }
  function stop() {
    live = false;
    resetting = null;
    last = 0;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function loop(now) {
    frame = 0;
    if (!live || !onScreen() || calm.matches) {
      last = 0;
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.075) : 0;
    last = now;
    if (resetting) {
      const r = resetting;
      r.age += dt;
      const p = Math.min(1, r.age / r.length);
      const ease = p * p * (3 - 2 * p);
      t = r.from + (r.goal - r.from) * ease;
      if (p >= 1) {
        t = 0;
        if (r.fire) glow.advance();
        else stop();
        resetting = null;
      }
    } else {
      t = Math.min(model.end, t + dt);
      if (t === model.end) stop();
    }
    render();
    wake();
  }
  function rearm(fire) {
    stop();
    if (calm.matches) {
      if (fire) glow.advance();
      t = fire ? model.held : 0;
    } else {
      if (t !== model.end && t > 0.01) {
        const goal = t < model.strike ? 0 : model.end;
        resetting = {
          age: 0,
          from: t,
          goal,
          length: Math.min(0.8, 0.26 + Math.abs(goal - t) * 0.13),
          fire,
        };
      } else {
        t = 0;
        if (fire) glow.advance();
      }
      live = fire || !!resetting;
    }
    render();
    wake();
  }
  function toggle() {
    if (calm.matches) {
      const stops = [1.2, 2.25, model.held, model.open, model.end];
      t = stops.find((v) => v > t + 0.0001) ?? 0;
    } else if (live) stop();
    else {
      if (t >= model.end) t = 0;
      live = true;
    }
    render();
    wake();
  }
  byID("fire").onclick = () => rearm(true);
  byID("reset").onclick = () => rearm(false);
  play.onclick = toggle;
  cut.onclick = () => {
    const open = byID("world").toggleAttribute("data-open");
    attr(cut, "aria-pressed", open);
  };
  supply.oninput = render;
  pulse.oninput = () => {
    stop();
    t = pulseTime(Number(pulse.value));
    render();
  };
  pulse.onpointerdown = () => {
    stop();
    render();
  };
  timeline.max = model.end;
  timeline.oninput = () => {
    stop();
    t = Number(timeline.value);
    render();
  };
  timeline.onpointerdown = () => {
    stop();
    render();
  };
  document.querySelector(".ticks").innerHTML = [1.2, model.strike, model.open]
    .map((n) => `<i style="left:${(100 * n) / model.end}%"></i>`)
    .join("");
  function viewchange() {
    last = 0;
    if (!onScreen()) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else wake();
  }
  document.addEventListener("visibilitychange", viewchange);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    viewchange();
  }).observe(byID("stage"));
  calm.addEventListener("change", () => {
    stop();
    render();
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.repeat ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      help.open ||
      photo.open
    )
      return;
    if (e.code === "Space" && !e.target.closest("button")) {
      e.preventDefault();
      rearm(true);
    }
    if (e.key.toLowerCase() === "k") toggle();
    if (e.key.toLowerCase() === "c") cut.click();
    if (e.key === "Escape" && byID("stage").hasAttribute("data-zoom"))
      byID("fit").click();
  });
  byID("guide").onclick = () => {
    help.showModal();
    viewchange();
  };
  byID("print").onclick = () => {
    svg = glow.print(state);
    byID("proof").innerHTML = svg;
    value(
      "details",
      state.target + " kV · " + state.delivered.toFixed(2) + " J released",
    );
    photo.showModal();
    viewchange();
  };
  byID("save").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
    );
    a.download = `nightglass-${state.target}kV.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  byID("closePrint").onclick = () => photo.close();
  byID("closeGuide").onclick = () => help.close();
  for (const modal of [help, photo]) {
    modal.onclose = viewchange;
    modal.onclick = (e) => {
      if (e.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        modal.close();
    };
  }
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      full.hidden = true;
    }
  };
  document.addEventListener("fullscreenchange", () => {
    const isFull = !!document.fullscreenElement;
    describe(full, isFull ? "Exit full screen" : "Enter full screen");
    full.innerHTML = isFull ? config.contract : config.expand;
  });
  function startGuide() {
    stop();
    render();
    const from = state;
    const returning = from.t >= model.strike && from.t < model.end;
    return (mm) => {
      const gap = Math.max(
        model.at(model.strike, from.target).gap,
        Math.min(model.rest, from.gap - mm),
      );
      t =
        gap === from.gap
          ? from.t
          : model.timeAtGap(gap, from.target, returning);
      render();
    };
  }
  microscope(config, () => glow.draw(), startGuide);
  render();
}
