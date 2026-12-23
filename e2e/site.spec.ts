import type { Page } from "@playwright/test";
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

const prompt = (page: Page) => page.getByLabel(/Type a page/);

test.describe("navbar", () => {
  test("completes with Tab and opens with Enter", async ({ page }) => {
    await page.goto("/");
    await prompt(page).pressSequentially("pro");
    await expect(page.locator("#prompt .hint")).toHaveText("projects");
    await page.keyboard.press("Tab");
    await expect(prompt(page)).toHaveValue("projects");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/projects/");
  });

  test("Tab leaves the field when there is nothing to complete", async ({
    page,
  }) => {
    await page.goto("/");
    await prompt(page).focus();
    await page.keyboard.press("Tab");
    await expect(prompt(page)).not.toBeFocused();
  });

  test("goes up with ..", async ({ page }) => {
    await page.goto("/projects/quick-snip/");
    await prompt(page).fill("../..");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/");
  });

  test("an unknown page shows the 404", async ({ page }) => {
    await page.goto("/projects/");
    await prompt(page).fill("nope");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This page fell apart",
    );
  });
});

test("suggestions on the 404 page start from the home page", async ({
  page,
}) => {
  await page.goto("/projects/nope/");
  await prompt(page).pressSequentially("pro");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/projects/");
});

test("breadcrumbs fit on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/projects/finger-chooser/");
  for (const name of ["projects", "finger-chooser"]) {
    const crumb = page.getByRole("navigation").getByRole("link", { name });
    expect(await crumb.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    );
  }
});

test("suggested text is as readable as the rest", async ({ page }) => {
  await page.goto("/");
  await prompt(page).pressSequentially("pro");
  const opacity = await page.evaluate(() => [
    getComputedStyle(document.querySelector("#prompt .hint") as Element)
      .opacity,
    getComputedStyle(
      document.querySelector("#prompt input") as Element,
      "::placeholder",
    ).opacity,
  ]);
  expect(opacity).toEqual(["1", "1"]);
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
