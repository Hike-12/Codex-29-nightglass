import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { pressModel } from "../press/model.mjs";
import { grow } from "../press/figure.mjs";

const model = pressModel();
const url = "/lightning-press.html";
test.describe.configure({ mode: "default", timeout: 60_000 });

const set = async (page: Page, id: string, amount: number) => {
  await page.locator("#" + id).evaluate((el: HTMLInputElement, n) => {
    el.value = String(n);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, amount);
};

test("stack capacitance, actuator travel, charge and pulse conservation", () => {
  expect(model.C).toBeCloseTo(4e-9, 19);
  expect(model.cell.gaps).toEqual(16);
  expect(model.open - model.strike).toBeCloseTo(3.5, 10);
  for (const setting of [50, 96, 120]) {
    const peak = setting * 1000 * (1 - Math.exp(-2.4 / 0.36));
    const energy = 2e-9 * peak * peak;
    const rest = model.at(0, setting);
    expect(rest.gap).toBe(model.rest);
    expect(rest.energy).toBe(0);
    expect(rest.relay).toBe(0);
    const shot = model.at(model.strike, setting);
    expect(shot.relay).toBe(1);
    expect(shot.gap).toBeCloseTo(setting / 2, 9);
    expect(shot.v).toBeCloseTo(peak, 8);
    expect(shot.energy).toBeCloseTo(energy, 9);
    const tau = model.at(model.strike + 0.5, setting);
    expect(tau.elapsed).toBeCloseTo(0.00005, 10);
    expect(tau.v).toBeCloseTo(peak / Math.E, 7);
    expect(tau.current).toBeCloseTo(peak / (Math.E * 12500), 10);
    const done = model.at(model.end, setting);
    expect(done.gap).toBe(126);
    expect(done.current).toBe(0);
    expect(done.relay).toBe(0);
    for (let gap = setting / 2; gap <= model.rest; gap += 0.5) {
      for (const up of [false, true]) {
        const time = model.timeAtGap(gap, setting, up);
        expect(model.at(time, setting).gap).toBeCloseTo(gap, 4);
        expect(time > model.strike).toBe(up);
      }
    }
    for (let us = 0; us <= 350; us += 5) {
      const q = model.at(model.strike + us * 0.01, setting);
      expect(q.energy + q.delivered).toBeCloseTo(energy, 8);
      expect(q.gap).toBeCloseTo(model.rest - model.travel * q.stroke, 10);
    }
  }
  const first = grow(3);
  expect(first).toEqual(grow(3));
  expect(first[2].d).not.toBe(grow(4)[2].d);
});

test("file works offline, including the calibrated meters, sliders and cutaway", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  const remote: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url());
  });
  await context.setOffline(true);
  await page.goto(pathToFileURL(resolve("public/lightning-press.html")).href);
  await expect(page.locator("#staticLight")).toHaveCSS("display", "none");
  await expect(page.locator("#gl")).toBeVisible();
  await expect(page.locator("#phase")).toHaveText("Pulse held");
  await page.getByRole("button", { name: "Cutaway" }).click();
  await expect(page.locator("#cut")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".shutter").first()).toHaveCSS("opacity", "0");
  await expect(page.locator('[data-part$=".electrode"]')).toHaveCount(2);
  await expect(page.locator('[data-part$=".piston-crown"]')).toBeVisible();
  for (const [v, t] of [
    [50, 0],
    [50, 2.4],
    [96, 2.12],
    [120, 2.9],
    [50, 5.99],
    [96, 7.3],
  ]) {
    await set(page, "supply", v);
    await set(page, "time", t);
    const s = model.at(t, v);
    await expect(page.locator("#volts")).toHaveText((s.v / 1000).toFixed(1));
    await expect(page.locator("#joules")).toHaveText(s.energy.toFixed(2));
    await expect(page.locator("#distance")).toHaveText(s.gap.toFixed(1));
    await expect(page.locator("#released")).toHaveText(
      s.exposure ? s.delivered.toFixed(2) + " J released" : "No exposure",
    );
    await expect(page.locator("#amperes")).toHaveText(
      s.current.toFixed(2) + " A",
    );
    for (const [id, angle] of [
      ["energy", s.energy / 30],
      ["voltage", s.v / 120000],
    ] as const) {
      const rotation = await page
        .locator(`[data-needle=${id}]`)
        .getAttribute("transform");
      expect(Number(rotation?.slice(7, -1))).toBeCloseTo(-108 + 216 * angle, 8);
    }
    const motion = await page.locator("[data-drive]").evaluateAll((els) =>
      els.map((el) => {
        const g = el as SVGGElement;
        const { e, f } = g.transform.baseVal.getItem(0).matrix;
        return {
          x: e,
          y: f,
          axis: g.dataset.vector!.split(",").map(Number),
          drive: g.dataset.drive!,
        };
      }),
    );
    expect(new Set(motion.map((m) => m.drive))).toEqual(
      new Set(["stroke", "relay", "latch"]),
    );
    for (const { x, y, axis, drive } of motion) {
      expect(x).toBeCloseTo(s[drive] * axis[0], 4);
      expect(y).toBeCloseTo(s[drive] * axis[1], 4);
    }
  }
  await set(page, "pulse", 50);
  await expect(page.locator("#time")).toHaveValue("2.9");
  await expect(page.locator("#micros")).toHaveText("50 µs");
  await page.keyboard.press("c");
  await expect(page.locator("#cut")).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});

test("scrubbing the top and bottom of the chart updates the same print", async ({
  page,
}) => {
  await page.goto(url);
  const graph = (await page.locator(".trace").boundingBox())!;
  for (const [fraction, y] of [
    [0.2, 1],
    [0.8, graph.height - 1],
  ]) {
    await page.mouse.click(graph.x + fraction * graph.width, graph.y + y);
    const us = Number(await page.locator("#pulse").inputValue());
    expect(Math.abs(us - fraction * 350)).toBeLessThan(3);
    const shot = model.at(model.strike + us / 100, 96);
    await expect(page.locator("#released")).toHaveText(
      shot.delivered.toFixed(2) + " J released",
    );
  }
  await expect(page.locator("#preview use")).toHaveAttribute(
    "href",
    "#crystal",
  );
  await page.locator("#print").click();
  const paths = (id: string) =>
    page
      .locator(id + " path")
      .evaluateAll((list) => list.map((path) => path.getAttribute("d")));
  expect(await paths("#crystal")).toEqual(await paths("#print-pattern"));
});

test("fire, pause, run through return, magnify and download the exposed print", async ({
  page,
}) => {
  await page.goto(url);
  // Match the Anatomy capture tool's overscan. Chrome may report a temporary
  // offscreen stage during capture without sending the matching return event.
  const cdp = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  await cdp.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: -4, y: -4, width: width + 8, height: height + 8, scale: 1 },
    captureBeyondViewport: true,
  });
  await cdp.detach();
  await page.locator("#stage").focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#phase")).toHaveText(/Charging|Lowering/, {
    timeout: 12000,
  });
  await page.keyboard.press("k");
  const time = await page.locator("#time").inputValue();
  await page.waitForTimeout(140);
  expect(await page.locator("#time").inputValue()).toBe(time);
  await page.keyboard.press("k");
  await expect(page.locator("#phase")).toHaveText("Complete", {
    timeout: 27000,
  });
  await expect(page.locator("#distance")).toHaveText("126.0");
  await page.locator("#in").click();
  await expect(page.locator("#zoom")).toHaveText("145%");
  const plate = (await page.locator("#world").boundingBox())!;
  expect(
    Math.abs(plate.x + plate.width / 2 - page.viewportSize()!.width / 2),
  ).toBeLessThan(plate.width * 0.02);
  await page.keyboard.press("0");
  await expect(page.locator("#zoom")).toHaveText("100%");
  await page.locator("#print").click();
  const sample = await page
    .locator("#print-pattern path")
    .first()
    .getAttribute("d");
  expect(sample?.length).toBeGreaterThan(500);
  const download = page.waitForEvent("download");
  await page.locator("#save").click();
  const svg = await readFile(await (await download).path(), "utf8");
  expect(svg).toContain(sample);
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(svg).not.toContain("<script");
  await page.keyboard.press("Escape");
  await page.locator("#reset").click();
  await expect(page.locator("#phase")).toHaveText("Ready");
  await expect(page.locator("#print")).toBeDisabled();
});

test("moving the crosshead scrubs the same stroke and return as playback", async ({
  page,
}) => {
  await page.goto(url);
  await page.getByRole("button", { name: "Cutaway" }).click();
  const grip = page.locator("#grip");
  async function dragHead(distance: number) {
    const box = (await grip.boundingBox())!;
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + distance, { steps: 8 });
    await page.mouse.up();
    return Number(await page.locator("#time").inputValue());
  }
  await set(page, "time", 0);
  const time = await dragHead(30);
  expect(time).toBeGreaterThan(1.2);
  expect(time).toBeLessThan(model.strike);
  const expected = model.at(time, 96);
  expect(
    Math.abs(
      Number(await page.locator("#distance").textContent()) - expected.gap,
    ),
  ).toBeLessThan(0.15);
  await expect(page.locator("#volts")).toHaveText(
    (expected.v / 1000).toFixed(1),
  );
  await dragHead(170);
  await expect(page.locator("#distance")).toHaveText("48.0");
  await expect(page.locator("#print")).toBeDisabled();
  await set(page, "time", model.held);
  expect(await dragHead(-30)).toBeGreaterThan(model.open);
  await expect(page.locator("#print")).toBeEnabled();
  await dragHead(-130);
  await expect(page.locator("#phase")).toHaveText("Complete");
});

test("the same exposure survives a lost and restored WebGL context", async ({
  page,
}) => {
  await page.goto(url);
  await set(page, "supply", 120);
  await set(page, "pulse", 35);
  await page.locator("#print").click();
  const pattern = await page
    .locator("#print-pattern path")
    .evaluateAll((paths) => paths.map((path) => path.getAttribute("d")));
  await page.locator("#closePrint").click();
  await page.locator("#gl").evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext("webgl")!;
    const extension = gl.getExtension("WEBGL_lose_context")!;
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        canvas.addEventListener(
          "restore-test-context",
          () => extension.restoreContext(),
          { once: true },
        );
      },
      { once: true },
    );
    extension.loseContext();
  });
  await expect(page.locator("#staticLight")).toBeVisible();
  expect(
    await page
      .locator("#crystal path")
      .evaluateAll((paths) => paths.map((path) => path.getAttribute("d"))),
  ).toEqual(pattern);
  await page.locator("#gl").dispatchEvent("restore-test-context");
  await expect(page.locator("#staticLight")).toHaveCSS("display", "none");
  await expect(page.locator("#micros")).toHaveText("35 µs");
  await expect(page.locator("#volts")).toHaveText(
    (model.at(2.75, 120).v / 1000).toFixed(1),
  );
  await page.locator("#time").press("End");
  await expect(page.locator("#phase")).toHaveText("Complete");
  await page.locator("#time").press("Home");
  await expect(page.locator("#phase")).toHaveText("Ready");
});

test("phone layout, still phases, new patterns, and a complete SVG fallback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...args: unknown[]) {
        return kind.startsWith("webgl")
          ? null
          : Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  const branches = page.locator("#crystal path").first();
  await expect(branches).toBeVisible();
  const shot = await branches.getAttribute("d");
  await page.locator("#fire").click();
  expect(await branches.getAttribute("d")).not.toEqual(shot);
  await page.waitForTimeout(250);
  await expect(page.locator("#time")).toHaveValue("2.82");
  await page.getByRole("button", { name: "Advance one phase" }).click();
  await expect(page.locator("#time")).toHaveValue("5.9");
  await page.locator("#guide").click();
  await expect(page.locator("#help")).toBeVisible();
  await page.locator("#closeGuide").click();
  await page.locator("#print").click();
  await expect(page.locator("#save")).toBeInViewport();
  await page.locator("#closePrint").click();
  for (const [width, height] of [
    [320, 568],
    [320, 640],
    [390, 600],
    [568, 320],
    [844, 390],
    [375, 812],
    [390, 844],
    [540, 720],
    [768, 1024],
    [900, 591],
    [1024, 768],
    [1280, 720],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
        ),
      )
      .toBe(true);
    const collisions = await page.evaluate(() => {
      const labels = [
        ".title",
        "#scope",
        ".trace",
        "#print",
        "#telemetry",
        ".magnify",
        ".mast",
        ".controls",
      ];
      const overlaps: string[] = [];
      for (const [index, name] of labels.entries()) {
        const el = document.querySelector(name)!;
        const a = el.getBoundingClientRect();
        for (const other of labels.slice(index + 1)) {
          const next = document.querySelector(other)!;
          if (el.contains(next)) continue;
          const b = next.getBoundingClientRect();
          if (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
          )
            overlaps.push(name + " and " + other);
        }
      }
      return overlaps;
    });
    expect(collisions, `${width} × ${height}`).toEqual([]);
    for (const id of [
      "cut",
      "print",
      "fire",
      "supply",
      "time",
      "pulse",
      "in",
      "play",
    ])
      await expect(page.locator("#" + id)).toBeInViewport({ ratio: 0.99 });
  }
});
