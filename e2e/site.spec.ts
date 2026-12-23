import type { Page } from "@playwright/test";
import { profile } from "../src/data/profile";
import { projects } from "../src/data/projects";
import { contrastRatio } from "../src/lib/color";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404/ });

const theme = (page: Page) =>
  page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      background: style.getPropertyValue("--background-color").trim(),
      text: style.getPropertyValue("--color").trim(),
    };
  });

const palette = (page: Page) => page.locator("#colors");
const openPalette = (page: Page) =>
  page.getByRole("button", { name: "Colors", exact: true }).click();

const nav = (page: Page) => page.getByRole("navigation", { name: "Site" });

test.describe("navbar", () => {
  test("every page can be reached by clicking", async ({ page }) => {
    const seen = new Set<string>();
    const queue = ["/"];
    for (let path = queue.pop(); path; path = queue.pop()) {
      if (seen.has(path)) continue;
      seen.add(path);
      await page.goto(path);
      const links = await page
        .locator("a[href^='/']:visible")
        .evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
      queue.push(...links);
    }
    expect([...seen].sort()).toEqual(
      [
        "/",
        "/projects/",
        "/format-text/",
        ...projects.map((project) => `/projects/${project.slug}/`),
      ].sort(),
    );
  });

  test("shows where you are and leads back", async ({ page }) => {
    await page.goto("/projects/quick-snip/");
    const link = nav(page).getByRole("link", { name: "Projects" });
    await expect(link).toHaveAttribute("aria-current", "true");
    await link.click();
    await expect(page).toHaveURL("/projects/");
    await expect(link).toHaveAttribute("aria-current", "page");
    await nav(page).getByRole("link", { name: profile.name }).click();
    await expect(page).toHaveURL("/");
    await expect(link).not.toHaveAttribute("aria-current");
  });

  test("is easy to tap on the smallest phones", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/projects/finger-chooser/");
    const targets = await page
      .locator(".site-header :is(a, button):visible")
      .evaluateAll((all) =>
        all.map((el) => {
          const { x, right, width, height } = el.getBoundingClientRect();
          return { x, right, width, height };
        }),
      );
    expect(targets).toHaveLength(3);
    let end = 0;
    for (const { x, right, width, height } of targets) {
      expect(width).toBeGreaterThanOrEqual(44);
      expect(height).toBeGreaterThanOrEqual(44);
      expect(x).toBeGreaterThanOrEqual(end);
      end = right;
    }
    expect(end).toBeLessThanOrEqual(320);
  });
});

test.describe("colors", () => {
  // Playwright disables both features, so the browser's events are simulated.
  for (const [name, event] of [
    ["restored by Back", "pageshow"],
    ["prepared in advance", "prerenderingchange"],
  ] as const)
    test(`a page ${name} takes the newest color`, async ({ page }) => {
      const wake = () =>
        page.evaluate((type) => {
          localStorage.setItem("background-color", "#123456");
          if (type === "pageshow")
            dispatchEvent(new PageTransitionEvent(type, { persisted: true }));
          else document.dispatchEvent(new Event(type));
        }, event);

      await page.goto("/");
      await wake();
      expect(await theme(page)).toEqual({
        background: "#123456",
        text: "#ffffff",
      });

      await page.goto("/nope/");
      const { background } = await theme(page);
      await wake();
      expect((await theme(page)).background).toBe(background);
    });

  test("open next to the page, not over it", async ({ page }) => {
    await page.goto("/");
    await expect(palette(page)).toBeHidden();
    await openPalette(page);
    await expect(palette(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(palette(page)).toBeHidden();
    await openPalette(page);
    await page.mouse.click(5, 500);
    await expect(palette(page)).toBeHidden();
  });

  test("a chosen color is marked and survives a new page", async ({ page }) => {
    await page.goto("/");
    await openPalette(page);
    await page.getByRole("button", { name: "Midnight" }).click();
    // The color under the mouse grows, which must not add scrollbars.
    expect(
      await palette(page).evaluate((el) => getComputedStyle(el).overflow),
    ).toBe("visible");
    await expect(
      page.getByRole("button", { name: "Midnight" }),
    ).toHaveAttribute("aria-pressed", "true");
    const chosen = await theme(page);
    expect(chosen.text).toBe("#ffffff");
    await page.goto("/projects/");
    expect(await theme(page)).toEqual(chosen);
    await openPalette(page);
    await expect(
      page.getByRole("button", { name: "Midnight" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("surprises can be repeated quickly and undone", async ({ page }) => {
    await page.goto("/");
    const first = await theme(page);
    const undo = page.getByRole("button", { name: "Undo" });
    await openPalette(page);
    await expect(undo).toBeDisabled();
    const box = await page
      .getByRole("button", { name: "Surprise me" })
      .boundingBox();
    if (!box) throw new Error("no button");
    // Faster than the animation, as an impatient visitor would.
    for (let i = 0; i < 4; i++) {
      await page.mouse.click(box.x + 20, box.y + 10);
      await page.waitForTimeout(60);
    }
    await expect(palette(page)).toBeVisible();
    await expect
      .poll(async () => (await theme(page)).background)
      .not.toBe(first.background);
    const { background, text } = await theme(page);
    expect(contrastRatio(background, text)).toBeGreaterThan(4.5);
    for (let i = 0; i < 4; i++) await undo.click();
    await expect
      .poll(async () => (await theme(page)).background)
      .toBe(first.background);
    await expect(undo).toBeDisabled();
  });

  test("any color can be picked", async ({ page }) => {
    await page.goto("/");
    await openPalette(page);
    await page.getByLabel("Your own").fill("#336699");
    await expect
      .poll(() => theme(page))
      .toEqual({ background: "#336699", text: "#ffffff" });
  });

  test("work with storage blocked", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    });
    await page.goto("/");
    const before = await theme(page);
    await openPalette(page);
    await page.getByRole("button", { name: "Surprise me" }).click();
    await expect
      .poll(async () => (await theme(page)).background)
      .not.toBe(before.background);
  });
});

test.describe("cursor", () => {
  test("follows the mouse and reacts to links", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(300, 300);
    const cursor = page.locator("#cursor");
    await expect(cursor).toBeVisible();
    await page.getByRole("link", { name: "All projects" }).hover();
    await expect(cursor).toHaveAttribute("data-state", "pointer");
    await page.locator("h1").hover();
    await expect(cursor).toHaveAttribute("data-state", "text");
  });

  test("replaces the native cursor in the margins too", async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 800 });
    await page.goto("/");
    await page.mouse.move(20, 400);
    await expect(page.locator("#cursor")).toBeVisible();
    expect(
      await page.evaluate(
        () =>
          getComputedStyle(document.elementFromPoint(20, 400) as Element)
            .cursor,
      ),
    ).toBe("none");
  });

  test("gives way to the native one over the palette", async ({ page }) => {
    await page.goto("/");
    await openPalette(page);
    const button = page.getByRole("button", { name: "Surprise me" });
    await button.hover();
    await expect(page.locator("#cursor")).toBeHidden();
    expect(await button.evaluate((el) => getComputedStyle(el).cursor)).not.toBe(
      "none",
    );
  });

  test("does not exist on touch devices", async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 800 },
    });
    const page = await context.newPage();
    await page.goto("http://localhost:4322/");
    await expect(page.locator("#cursor")).toHaveCount(0);
    await context.close();
  });
});

test("format text converts as you type and when the style changes", async ({
  page,
}) => {
  await page.goto("/format-text/");
  await page.getByLabel("Text", { exact: true }).fill("my variable name");
  await expect(page.locator("output")).toHaveText("myVariableName");
  await page.getByLabel("Style").selectOption("snake_case");
  await expect(page.locator("output")).toHaveText("my_variable_name");
});

for (const width of [375, 768, 1440])
  test(`nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/projects/", "/projects/cron-toolkit/"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
