import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404|ERR_INTERNET_DISCONNECTED/ });

const stage = (page: Page) => page.locator("#stage");
const toggle = (page: Page) => page.locator("#stage-toggle");

test.describe("404", () => {
  for (const path of ["/nope", "/nope/", "/projects/nope", "/a/b/c.txt"])
    test(`${path} gets the site's own page`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "This page fell apart",
      );
      await expect(page.locator("#missing")).toHaveText(path);
    });

  test("is written with the letters of the address", async ({ page }) => {
    await page.addInitScript(() => {
      const { fillText } = CanvasRenderingContext2D.prototype;
      const drawn: string[] = [];
      Object.assign(window, { drawn });
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
        drawn.push(text);
        fillText.call(this, text, ...rest);
      };
    });
    await page.goto("/nope/");
    await expect(stage(page)).toHaveAttribute("data-ready");
    const drawn = await page.evaluate(
      () => (window as unknown as { drawn: string[] }).drawn,
    );
    expect(drawn.join("")).toMatch(/^NOPENOPE[NOPE]+$/);
  });

  for (const [name, address] of [
    ["one long word", `/${"supercalifragilistic".repeat(80)}/`],
    ["many folders", `${"/folder".repeat(200)}/`],
    ["emoji", `/${encodeURIComponent("🐶".repeat(100))}/`],
  ] as const)
    test(`stays tidy with a huge address: ${name}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto(address);
      await expect(page.locator("#missing")).toContainText("…");
      const { overflow, height, art } = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        height: document.querySelector("#missing")?.getClientRects().length,
        art: document.querySelector("#stage")?.clientHeight,
      }));
      expect(overflow).toBeLessThanOrEqual(0);
      expect(height).toBeLessThanOrEqual(4);
      expect(art).toBeLessThan(150);
    });

  test("shows the address as text, never as markup", async ({ page }) => {
    await page.goto("/%3Cimg%20src=x%20onerror=alert(1)%3E/");
    await expect(page.locator("#missing")).toHaveText(
      "/<img src=x onerror=alert(1)>/",
    );
    await expect(page.locator("main img")).toHaveCount(0);
  });

  test("copes with an address that cannot be decoded", async ({ page }) => {
    // The test server refuses this address by itself.
    await page.route(/%E0/, (route) =>
      route.fulfill({
        path: "dist/404.html",
        status: 404,
        contentType: "text/html",
      }),
    );
    await page.goto("/%E0%A4%A/");
    await expect(page.locator("#missing")).toHaveText("/%E0%A4%A/");
  });
});

test.describe("letters", () => {
  test("fall when the mouse goes through them", async ({ page }) => {
    await page.goto("/nope/");
    await expect(stage(page)).toHaveAttribute("data-state", "whole");
    const box = await stage(page).boundingBox();
    if (!box) throw new Error("no stage");
    await page.mouse.move(box.x, box.y + 60);
    await page.mouse.move(box.x + 700, box.y + 100, { steps: 15 });
    await expect(stage(page)).toHaveAttribute("data-state", "loose");
  });

  test("fall and go back with the keyboard", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/nope/");
    await expect(toggle(page)).toHaveText("Knock it all down");
    await toggle(page).focus();
    await page.keyboard.press("Enter");
    await expect(toggle(page)).toHaveText("Put it back together");
    await page.waitForTimeout(500);
    await page.keyboard.press("Enter");
    await expect(stage(page)).toHaveAttribute("data-state", "whole");
    await expect(toggle(page)).toHaveText("Knock it all down");
  });

  test("one falls by itself, unless motion is unwelcome", async ({ page }) => {
    await page.goto("/nope/");
    await expect(stage(page)).toHaveAttribute("data-state", "loose", {
      timeout: 4_000,
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.waitForTimeout(2_500);
    await expect(stage(page)).toHaveAttribute("data-state", "whole");
  });

  test("are drawn, and fit again after a resize", async ({ page }) => {
    await page.goto("/nope/");
    const ink = () =>
      page.evaluate(() => {
        const canvas =
          document.querySelector<HTMLCanvasElement>("#stage canvas");
        const data = canvas
          ?.getContext("2d")
          ?.getImageData(0, 0, canvas.width, canvas.height).data;
        return data?.filter((value, i) => i % 4 === 3 && value > 0).length;
      });
    await expect.poll(ink).toBeGreaterThan(500);
    await page.setViewportSize({ width: 390, height: 800 });
    await expect.poll(ink).toBeGreaterThan(200);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
});

test.describe("offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("the dog is still there", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.goto("/dog/");
    await page.keyboard.press("Space");
    await expect(page.locator("#runner")).toHaveAttribute(
      "data-phase",
      "running",
    );
  });

  test("a page drifts away and then recovers", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.goto("/projects/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "This page drifted away",
    );
    await toggle(page).click();
    await expect(stage(page)).toHaveAttribute("data-state", "loose");
    await context.setOffline(false);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Projects",
    );
  });
});
