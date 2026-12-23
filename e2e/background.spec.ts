import { chromium, type Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** What the letter canvas shows right now, and whether it matches its size. */
const letters = (page: Page) =>
  page.evaluate(() => {
    const source = document.querySelector<HTMLCanvasElement>(".letters");
    if (!source || source.width === 0) return { ink: 0, sum: 0, color: -1 };
    const copy = new OffscreenCanvas(source.width, source.height);
    const context = copy.getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.drawImage(source, 0, 0);
    const { data } = context.getImageData(0, 0, copy.width, copy.height);
    let [ink, sum, color, strongest] = [0, 0, -1, 0];
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] as number;
      if (alpha === 0) continue;
      ink++;
      sum = (sum * 31 + alpha) % 1_000_000_007;
      if (alpha > strongest) {
        strongest = alpha;
        color = data[i] as number;
      }
    }
    return { ink, sum, color, width: source.width };
  });

const drawn = (page: Page) =>
  expect.poll(async () => (await letters(page)).ink).toBeGreaterThan(1000);

test("letters are drawn and fade over time", async ({ page }) => {
  await page.goto("/");
  await drawn(page);
  const { sum } = await letters(page);
  await expect.poll(async () => (await letters(page)).sum).not.toBe(sum);
});

test("letters stay still with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await drawn(page);
  const { sum } = await letters(page);
  await page.waitForTimeout(400);
  expect((await letters(page)).sum).toBe(sum);
});

test("letters take the opposite color of the text", async ({ page }) => {
  await page.goto("/");
  await drawn(page);
  expect((await letters(page)).color).toBeGreaterThan(240);
  await page.evaluate(() => {
    document.documentElement.style.setProperty("--color", "#ffffff");
    document.dispatchEvent(new Event("themechange"));
  });
  await expect.poll(async () => (await letters(page)).color).toBeLessThan(15);
});

test("letters follow the window size", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("/");
  await drawn(page);
  await page.setViewportSize({ width: 600, height: 900 });
  // Narrower than the window where scrollbars take up space.
  const width = await page.evaluate(() =>
    Math.round(
      document.documentElement.clientWidth * Math.min(devicePixelRatio, 2),
    ),
  );
  await expect.poll(async () => (await letters(page)).width).toBe(width);
  await drawn(page);
});

test("letters come back after the GPU context is lost", async ({ page }) => {
  // Gives the test a handle on the worker's WebGL context.
  await page.route(/background\.worker/, async (route) => {
    const response = await route.fetch();
    const hook = `const get = OffscreenCanvas.prototype.getContext;
      OffscreenCanvas.prototype.getContext = function (type, ...rest) {
        const context = get.call(this, type, ...rest);
        if (type === "webgl2") self.testGl = context;
        return context;
      };`;
    await route.fulfill({ response, body: hook + (await response.text()) });
  });
  await page.goto("/");
  await drawn(page);
  await page.workers()[0]?.evaluate(async () => {
    const { testGl } = self as unknown as { testGl: WebGL2RenderingContext };
    const lose = testGl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    await new Promise((resolve) => setTimeout(resolve, 100));
    lose?.restoreContext();
  });
  await page.waitForTimeout(300);
  await drawn(page);
  const { sum } = await letters(page);
  await expect.poll(async () => (await letters(page)).sum).not.toBe(sum);
});

test("the canvas is removed without WebGL2", async () => {
  test.slow(); // Starts another browser.
  const browser = await chromium.launch({
    channel: "chrome",
    headless: false,
    args: ["--disable-gpu", "--disable-software-rasterizer"],
  });
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const created = page.waitForEvent("worker");
  await page.goto("http://localhost:4322/");
  await created;
  await expect(page.locator(".letters")).toHaveCount(0);
  expect(errors).toEqual([]);
  await browser.close();
});
