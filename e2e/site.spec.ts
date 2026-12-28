import type { Page } from "@playwright/test";
import sharp from "sharp";
import { expect, test } from "./fixtures";

const background = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue(
      "--background-color",
    ),
  );
const palette = (page: Page) => page.locator("#colors");
const openPalette = (page: Page) =>
  page.getByRole("button", { name: "Colors", exact: true }).click();

test("the palette opens beside the page and closes easily", async ({
  page,
}) => {
  await page.goto("/");
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
  // The color under the mouse grows, which must not add scrollbars.
  await expect(palette(page)).toHaveCSS("overflow", "visible");
  await page.keyboard.press("Escape");
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
  await page.mouse.click(5, 500);
  await expect(palette(page)).toBeHidden();
});

test("colors change as fast as someone clicks, and stay", async ({ page }) => {
  await page.goto("/");
  const first = await background(page);
  await openPalette(page);
  const surprise = page.getByRole("button", { name: "Surprise me" });
  const box = await surprise.boundingBox();
  if (!box) throw new Error("no button");
  // Faster than the animation, as an impatient visitor would.
  for (let i = 0; i < 4; i++) {
    await page.mouse.click(box.x + 20, box.y + 10);
    await page.waitForTimeout(60);
  }
  await expect(palette(page)).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo" });
  for (let i = 0; i < 4; i++) await undo.click();
  await expect(undo).toBeDisabled();
  expect(await background(page)).toBe(first);

  await page.getByRole("button", { name: "Lilac" }).click();
  await expect(page.locator(".spread")).toHaveCount(0);
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(201, 184, 255)",
  );
  await page.goto("/projects/");
  expect(await background(page)).toBe("#c9b8ff");
});

test("the page follows the computer until a mode is chosen", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveCSS("background-color", "rgb(29, 43, 83)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("background-color", "rgb(245, 206, 77)");
  await openPalette(page);
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(palette(page).locator(".swatch:visible")).toHaveCount(8);
  await expect(page.locator(".spread")).toHaveCount(0);

  // The next page has the color before its body exists.
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      observer.disconnect();
      document.documentElement.dataset.first = getComputedStyle(
        document.documentElement,
      ).backgroundColor;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/projects/");
  await expect(root).toHaveAttribute("data-first", "rgb(29, 43, 83)");
  await expect(page.locator("link[rel=icon]")).toHaveAttribute(
    "href",
    /1d2b53/,
  );
});

test("framed areas let a new color through", async ({ page }) => {
  for (const [path, framed] of [
    ["/", ".title-block"],
    ["/format-text/", "select, textarea, output"],
    ["/lucas/", ".game, .controls button"],
  ] as const) {
    await page.goto(path);
    const areas = await page.locator(framed).all();
    for (const area of areas)
      await expect(area).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.evaluate(() => {
      document.documentElement.classList.add("spreading");
    });
    for (const area of areas)
      await expect
        .soft(area, path)
        .toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
});

test("a job never looks like a personal project on a phone", async ({
  page,
}) => {
  await page.goto("/projects/");
  const width = () =>
    page
      .getByRole("heading", { name: "Work" })
      .last()
      .evaluate((heading) => heading.getBoundingClientRect().width);
  // Beside each other, one heading over the column is enough.
  expect(await width()).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await width()).toBeGreaterThan(50);
});

test("the keyboard focus shows on a project under the mouse", async ({
  page,
}) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "QuickSnip" });
  await link.hover();
  await page.keyboard.press("Tab");
  await link.focus();
  const caption = page.locator(".caption").first();
  await expect(caption).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).not.toHaveCSS("outline-color", "rgb(0, 0, 0)");
});

test("the cursor follows the mouse and gives way to the palette", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await page.goto("/");
  await page.mouse.move(20, 400);
  const cursor = page.locator("#cursor");
  await expect(cursor).toBeVisible();
  // The margins outside the content had both cursors once.
  await expect(page.locator("html")).toHaveCSS("cursor", "none");
  await page.getByRole("link", { name: "All projects" }).hover();
  await expect(cursor).toHaveAttribute("data-state", "pointer");
  await page.locator("h1").hover();
  await expect(cursor).toHaveAttribute("data-state", "text");
  await page.evaluate(() => scrollTo(0, 0));
  await openPalette(page);
  const surprise = page.getByRole("button", { name: "Surprise me" });
  await surprise.hover();
  await expect(cursor).toBeHidden();
  await expect(surprise).not.toHaveCSS("cursor", "none");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("there is no custom cursor", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#cursor")).toHaveCount(0);
  });
});

test("a project turns under the mouse, unless motion is unwelcome", async ({
  page,
}) => {
  const cover = page.locator('[data-cover="cron-toolkit"]');
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const link = page.getByRole("link", { name: "cron-toolkit" });
  await link.hover();
  await page.waitForTimeout(300);
  await expect(cover.locator("canvas")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await link.hover({ position: { x: 5, y: 5 } });
  await expect(cover).toHaveClass(/live/);
  // The hands of its clock keep moving.
  const drawing = () =>
    cover.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await drawing();
  await expect.poll(drawing).not.toBe(before);
});

test("the names of the parts come back after a project turned", async ({
  page,
}) => {
  await page.goto("/projects/cron-toolkit/");
  const cover = page.locator('[data-cover="cron-toolkit"]');
  const names = cover.locator("svg");
  await expect(names).toHaveCSS("opacity", "1");
  await cover.hover();
  await expect(names).toHaveCSS("opacity", "0");
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(names).toHaveCSS("opacity", "1");
  await expect(cover.locator("canvas")).toHaveCount(0);
});

test("the lines touch the letters of the name when a phone zooms in", async ({
  page,
}) => {
  // The height of the letters is no whole number of pixels at this width.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  // Only the name, white on black, in the corner that stays in view.
  await page.addStyleTag({
    content: `
      :root { --color: #fff !important; --background-color: #000 !important }
      * { animation: none !important; transition: none !important }
      body * { visibility: hidden }
      .word, .cap, .base { visibility: visible }
      header, .hello { display: none !important }
      .hero { align-content: start !important }
      .guide::before { opacity: 1 !important }
      .only-lines h1 { color: transparent }
      .only-letters .guide { visibility: hidden }`,
  });
  const zoom = 4;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: zoom });

  await page.evaluate(() => document.fonts.ready);

  /** First and last bright row, in the columns of the first letter. */
  const edges = async (only: "only-lines" | "only-letters") => {
    await page.evaluate((name) => {
      document.body.classList.remove("only-lines", "only-letters");
      document.body.classList.add(name);
      // Captured at once, the picture would still be the previous one.
      return new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
    }, only);
    const { data: png } = await cdp.send("Page.captureScreenshot");
    const { data, info } = await sharp(Buffer.from(png, "base64"))
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const area = await page.evaluate(() => {
      const word = document.querySelector(".word")?.getBoundingClientRect();
      const { width } = visualViewport ?? { width: innerWidth };
      if (!word) throw new Error("no name");
      return { left: word.left / width, bottom: word.bottom, width };
    });
    const scale = info.width / area.width;
    const left = Math.round(area.left * info.width);
    const rows = [];
    let tallest = -1;
    for (let y = 0; y < Math.min(info.height, area.bottom * scale); y++) {
      const start = (y * info.width + left) * info.channels;
      const row = data.subarray(start, start + 30 * scale * info.channels);
      if (row.some((value) => value > 127)) rows.push(y);
      // Up to the "d", and short of the scrollbar.
      const more = data.subarray(start, start + 90 * scale * info.channels);
      if (tallest < 0 && more.some((value) => value > 127)) tallest = y;
    }
    return { top: rows[0] ?? -1, bottom: rows.at(-1) ?? -1, tallest };
  };

  // Boxes are rounded to whole pixels, so the error depends on the position.
  for (const padding of [20, 20.3, 20.6]) {
    await page.locator(".hero").evaluate((hero, top) => {
      hero.style.paddingTop = `${top}px`;
    }, padding);
    const letters = await edges("only-letters");
    const lines = await edges("only-lines");
    expect(letters.top).toBeGreaterThan(0);
    expect(Math.abs(lines.top - letters.top)).toBeLessThanOrEqual(1);
    expect(Math.abs(lines.bottom - letters.bottom)).toBeLessThanOrEqual(1);
    // Some fonts, such as Android's, have a "d" that is taller than the "A".
    expect(Math.abs(lines.top - letters.tallest)).toBeLessThanOrEqual(1);
  }
});
