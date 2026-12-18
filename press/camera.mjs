export function microscope({ w, h, rise, foot }, redraw, startGuide) {
  const find = (id) => document.getElementById(id);
  const stage = find("stage"),
    world = find("world");
  const clamp = (x, l, r) => Math.min(r, Math.max(l, x));
  const pointers = new Map();
  let scale = 1,
    x = 0,
    y = 0,
    originX,
    originY,
    baseWidth,
    last,
    hand;
  function position() {
    const sw = stage.clientWidth,
      sh = stage.clientHeight;
    const width = baseWidth * scale,
      height = (width * h) / w;
    // Revealing the space previously used by the caption must also allow
    // a narrow machine to travel to the center of a wide viewport.
    const maxX = Math.max(Math.abs(originX - sw / 2), (width - sw * 0.72) / 2);
    const maxY = Math.max(0, (height - sh * 0.62) / 2);
    if (scale === 1) {
      x = 0;
      y = 0;
    }
    x = clamp(x, -maxX, maxX);
    y = clamp(y, -maxY, maxY);
    world.style.transform = `translate(${originX - width / 2 + x}px,${originY - height / 2 + y}px)`;
  }
  function resize() {
    const sw = stage.clientWidth,
      sh = stage.clientHeight;
    const style = getComputedStyle(stage);
    const metric = (key) =>
      parseFloat(style.getPropertyValue("--stage-" + key));
    const reserved = metric("foot");
    const head = metric("head");
    baseWidth = Math.min(
      sw * metric("share"),
      ((sh - reserved - head) * w) / h,
    );
    originX = sw * metric("center");
    originY = head + (sh - reserved - head) / 2;
    world.style.width = baseWidth * scale + "px";
    world.style.setProperty(
      "--anatomy-weight",
      clamp(baseWidth / 1100, 0.42, 0.78) * Math.pow(scale, 0.45) + "px",
    );
    position();
    redraw();
  }
  function zoom(factor, ax = originX, ay = originY, centerPlate = false) {
    const target = clamp(factor, 1, 5);
    x = ((x + originX - ax) * target) / scale + ax - originX;
    if (centerPlate)
      x =
        stage.clientWidth / 2 -
        originX -
        ((foot[0] - w / 2) * baseWidth * target) / w;
    y = ((y + originY - ay) * target) / scale + ay - originY;
    scale = target;
    find("out").disabled = scale === 1;
    find("in").disabled = scale === 5;
    stage.toggleAttribute("data-zoom", scale > 1);
    find("scope").inert = scale > 1;
    find("zoom").textContent = Math.round(scale * 100) + "%";
    find("fit").setAttribute(
      "aria-label",
      `Fit machine. Zoom ${Math.round(scale * 100)} percent`,
    );
    resize();
  }
  function point(e) {
    const rect = stage.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }
  function gesture() {
    const [[a, b], [c, d] = [a, b]] = [...pointers.values()];
    return { x: (a + c) * 0.5, y: (b + d) * 0.5, d: Math.hypot(a - c, b - d) };
  }
  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoom(
        scale *
          Math.exp(
            -clamp(e.deltaY * (e.deltaMode === 1 ? 15 : 1), -160, 160) * 0.0023,
          ),
        ...point(e),
      );
    },
    { passive: false },
  );
  stage.addEventListener("dblclick", (e) =>
    zoom(scale === 1 ? 2.5 : 1, ...point(e)),
  );
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, point(e));
    last = gesture();
    hand = null;
    if (e.target.id === "grip" && pointers.size === 1 && scale === 1) {
      hand = { y: last.y, pull: startGuide() };
      stage.classList.add("guiding");
    } else stage.classList.remove("guiding");
    if (scale > 1) stage.classList.add("drag");
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, point(e));
    const next = gesture();
    if (hand) {
      const delta = next.y - hand.y;
      if (Math.abs(delta) > 2) hand.moved = true;
      if (hand.moved) hand.pull((delta * w) / (baseWidth * rise));
      last = next;
      return;
    }
    x += next.x - last.x;
    y += next.y - last.y;
    if (last.d > 2 && next.d > 2)
      zoom((scale * next.d) / last.d, next.x, next.y);
    else position();
    last = next;
  });
  stage.addEventListener("lostpointercapture", (e) => {
    hand = null;
    stage.classList.remove("guiding");
    pointers.delete(e.pointerId);
    if (pointers.size) last = gesture();
    else stage.classList.remove("drag");
  });
  function stepZoom(factor) {
    // Center the loupe on the actual discharge rather than the empty space above it.
    const dy = foot[1] - h / 2;
    zoom(
      scale * factor,
      stage.clientWidth / 2,
      originY + (dy * baseWidth) / w,
      scale === 1,
    );
  }
  find("out").onclick = () => stepZoom(1 / 1.45);
  find("in").onclick = () => stepZoom(1.45);
  find("fit").onclick = () => zoom(1);
  document.addEventListener("keydown", (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      document.querySelector("dialog[open]")
    )
      return;
    if (e.key === "0") zoom(1);
    if (e.key === "+" || e.key === "=") stepZoom(1.45);
    if (e.key === "-") stepZoom(1 / 1.45);
    if (e.target === stage && e.key.startsWith("Arrow")) {
      e.preventDefault();
      if (e.key === "ArrowDown") y -= 40;
      if (e.key === "ArrowUp") y += 40;
      if (e.key === "ArrowLeft") x += 40;
      if (e.key === "ArrowRight") x -= 40;
      position();
    }
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  zoom(1);
}
