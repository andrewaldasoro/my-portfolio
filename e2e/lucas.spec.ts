import { expect, test } from "./fixtures";
import { ink } from "./ink";

test.use({ allowErrors: /status of 404/ });

test("Lucas appears once the whole 404 is down, and can be played", async ({
  page,
}) => {
  test.slow(); // The letters fall twice, then Lucas runs.
  await page.goto("/nope/");
  const lucas = page.getByRole("link", { name: "Play with Lucas" });
  const toggle = page.locator("#stage-toggle");
  await expect(lucas).toBeHidden();
  await toggle.click();
  await expect(lucas).toBeVisible({ timeout: 4_000 });
  await toggle.click();
  await expect(lucas).toBeHidden();
  await expect(page.locator("#stage")).toHaveAttribute("data-state", "whole");
  await toggle.click();
  await lucas.click({ timeout: 4_000 });
  await expect(page).toHaveURL("/lucas/");

  const game = page.locator("#runner");
  const root = page.locator("html");
  await expect.poll(() => ink(page, "#runner canvas")).toBeGreaterThan(500);
  await page.keyboard.press("Space");
  await expect(game).toHaveAttribute("data-phase", "running");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.down("ArrowDown");
  await expect(game).toHaveAttribute("data-low", "true");
  await page.keyboard.up("ArrowDown");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 6_000 });
  // The whole page follows the sky, without a fade that trails behind.
  await expect(root).toHaveCSS("background-color", "rgb(143, 208, 240)");
  await page.waitForTimeout(600); // A late press must not restart it.
  await game.click();
  await expect(game).toHaveAttribute("data-phase", "running");

  // No outline over the game, neither after a click nor with the keyboard,
  // which underlines the text below instead.
  await page.keyboard.press("Space");
  await expect(game).not.toBeFocused();
  await page.keyboard.press("Tab");
  await game.focus();
  await expect(game).toHaveCSS("outline-style", "none");
  await expect(game.locator(".label")).toHaveCSS(
    "text-decoration-line",
    "underline",
  );
});

// In a single frame, the whole page seemed to jump.
test("the text fades from black to white at nightfall", async ({ page }) => {
  await page.goto("/lucas/");
  const root = page.locator("html");
  const own = await root.evaluate((el) => getComputedStyle(el).backgroundColor);
  const shades = await root.evaluate(async (el) => {
    el.classList.add("sky");
    const paint = (detail: string) =>
      document.dispatchEvent(new CustomEvent("sky", { detail }));
    const shade = () =>
      Number(getComputedStyle(el).color.match(/\d+/)?.[0] ?? Number.NaN);
    const frame = () => new Promise(requestAnimationFrame);
    paint("#8fd0f0");
    await new Promise((done) => setTimeout(done, 1_000));
    paint("#17204a");
    const seen = [];
    for (const start = performance.now(); performance.now() - start < 1_000; ) {
      await frame();
      seen.push(shade());
    }
    return seen;
  });
  expect(shades.at(-1)).toBe(255);
  const steps = shades.map((shade, i) => shade - (shades[i - 1] ?? 0));
  expect(Math.max(...steps)).toBeLessThan(60);

  // The visitor's own color was only covered, never lost.
  await page.goto("/projects/");
  await expect(root).toHaveCSS("background-color", own);
});

test("there is no full screen button for a mouse", async ({ page }) => {
  await page.goto("/lucas/");
  await expect(page.locator("#duck")).toBeVisible();
  await expect(page.locator("#full")).toBeHidden();
});

test.describe("on a phone", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 664 },
  });

  test("the game fills the screen, upright and sideways", async ({ page }) => {
    // As on an iPhone. The real one would also resize the window of the test.
    await page.addInitScript(() =>
      Object.assign(Element.prototype, { requestFullscreen: undefined }),
    );
    await page.goto("/lucas/");
    const hint = page.getByText("Turn your phone to see further");
    const game = page.locator("#runner");
    await expect(hint).toBeHidden();
    await page.evaluate(() => scrollTo(0, 120));
    await page.getByRole("button", { name: "Full screen" }).tap();
    // Nothing behind the game can be reached.
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(4);

    for (const [width, height] of [
      [390, 664],
      [320, 454],
      [750, 342],
      [568, 232],
    ] as const) {
      await page.setViewportSize({ width, height });
      const upright = height > width;
      await expect(hint).toBeVisible({ visible: upright });
      const at = `${width} by ${height}`;
      const box = async (selector: string) => {
        const found = await page.locator(selector).boundingBox();
        if (!found) throw new Error(`${selector} is not there, ${at}`);
        expect(found.x, `${selector}, ${at}`).toBeGreaterThanOrEqual(0);
        expect(found.y, `${selector}, ${at}`).toBeGreaterThanOrEqual(0);
        expect(found.x + found.width, at).toBeLessThanOrEqual(width);
        expect(found.y + found.height, at).toBeLessThanOrEqual(height);
        return found;
      };
      expect(await box("#game")).toEqual({ x: 0, y: 0, width, height });
      const [scene, jump, duck] = [
        await box("#runner canvas"),
        await box("#jump"),
        await box("#duck"),
      ];
      await box("#full");
      // The highest jump is 162px above ground that is 14px from the end.
      expect(scene.height, at).toBeGreaterThan(176);
      expect(jump.x, at).toBeLessThan(duck.x);
      if (upright) expect(jump.y, at).toBeGreaterThan(scene.y + scene.height);
      else expect(scene.x, at).toBeGreaterThanOrEqual(jump.x + jump.width);
    }

    // Turning the phone does not stop a run.
    await page.setViewportSize({ width: 390, height: 664 });
    await game.tap();
    await expect(game).toHaveAttribute("data-phase", "running");
    await expect(hint).toBeHidden();
    await page.setViewportSize({ width: 750, height: 342 });
    await page.waitForTimeout(200);
    await expect(game).toHaveAttribute("data-phase", "running");
    await page.setViewportSize({ width: 390, height: 664 });
    await page.getByRole("button", { name: "Close full screen" }).tap();
    await expect(game).toHaveAttribute("data-phase", "over");
    expect(await page.evaluate(() => scrollY)).toBe(120);
  });
});
