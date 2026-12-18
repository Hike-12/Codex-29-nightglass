import { expect, test } from "@playwright/test";
import { cells, count, data, opdStep, travel } from "../src/model";

test("optical model recovers the bands from sampled detector power", () => {
  expect(data[0].detector(0)).toBeCloseTo(1);
  expect(data[0].detector(15)).toBeCloseTo(data[0].detector(-15));
  expect(data[0].signal).toHaveLength(count);
  expect(data[0].signal[count / 2]).toBe(data[0].detector(0));
  expect(data[0].signal[count - 1]).toBe(
    data[0].detector(travel - opdStep / 2),
  );
  expect(data[0].spectrum.every(({ transmission }) => transmission === 1)).toBe(
    true,
  );
  for (const [index, cell] of cells.entries()) {
    for (const [center, , opticalDepth] of cell.bands) {
      const nearest = data[index].spectrum.reduce((best, point) =>
        Math.abs(point.wavenumber - center) < Math.abs(best.wavenumber - center)
          ? point
          : best,
      );
      expect(nearest.transmission).toBeCloseTo(Math.exp(-opticalDepth), 1);
    }
  }
});

test("desktop inspection, WebGL, keyboard travel and scan playback", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const mirror = page.getByRole("slider", { name: /mirror travel/i });
  await expect(page.getByText("100.0")).toBeVisible();
  await expect(page.locator("canvas")).toHaveJSProperty(
    "width",
    await page.locator("canvas").evaluate((canvas) => canvas.clientWidth),
  );
  await expect(page.locator(".optical-layer")).toHaveCount(3);
  await page.getByRole("button", { name: "Inspect assembly" }).click();
  await expect(page.getByText("Exploded view")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Service view");
  await expect(page.locator(".readouts strong").nth(1)).toHaveText("0.0 %");
  await expect(
    page.getByRole("button", { name: "Reassemble" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reassemble" }).click();
  await mirror.focus();
  await mirror.press("End");
  await expect(mirror).toHaveValue("127.75");
  await page
    .getByRole("combobox", { name: "Reference cell" })
    .selectOption("2");
  await expect(
    page.getByRole("combobox", { name: "Reference cell" }),
  ).toHaveValue("2");
  await page.getByRole("button", { name: "Run scan" }).click();
  await page.getByRole("button", { name: "Pause scan" }).click();
  await expect(page.getByRole("status")).toHaveText("Paused");
  await expect(
    page.getByRole("button", { name: "Spectrum", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Resume scan" }).click();
  await expect(page.getByRole("status")).toHaveText("Scan complete", {
    timeout: 24000,
  });
  await expect(
    page.getByRole("button", { name: "Spectrum", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset instrument" }).click();
  await expect(mirror).toHaveValue("0");
  await expect(page.getByRole("status")).toHaveText("Ready");
  expect(errors).toEqual([]);
});

test("mobile controls work below the stage with WebGL disabled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, kind: string, options: unknown) {
        return kind.startsWith("webgl")
          ? null
          : Reflect.apply(getContext, this, [kind, options]);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator(".optical-layer")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page
    .getByRole("combobox", { name: "Reference cell" })
    .selectOption("1");
  const scan = page.getByRole("button", { name: "Run scan" });
  await scan.scrollIntoViewIfNeeded();
  await scan.click();
  await expect(page.getByRole("status")).toHaveText("Scan complete");
  await expect(
    page.getByRole("img", { name: /fourier-transform spectrum/i }),
  ).toBeVisible();
});

test("a normal-motion mobile scan starts with the optical bench offscreen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 425 });
  await page.goto("/");
  const cell = page.getByRole("combobox", { name: "Reference cell" });
  await cell.scrollIntoViewIfNeeded();
  await expect(page.locator(".instrument")).not.toBeInViewport();
  await cell.selectOption("2");
  await page.getByRole("button", { name: "Run scan" }).click();
  await expect(page.getByRole("status")).toHaveText("Scan complete", {
    timeout: 24000,
  });
});
