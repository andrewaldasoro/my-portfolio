import AxeBuilder from "@axe-core/playwright";
import { profile } from "../src/data/profile";
import { projects } from "../src/data/projects";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404/ });
test.describe.configure({ timeout: 30_000 });

const pages = [
  "/",
  "/projects/",
  "/format-text/",
  "/offline/",
  "/lucas/",
  "/nope/",
  ...projects.map((project) => `/projects/${project.slug}/`),
];

test("every page is accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of pages) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect
      .soft(
        violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`),
        path,
      )
      .toEqual([]);
  }
});

test("the dark mode is accessible, with its colors open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  for (const path of ["/projects/", "/format-text/", "/"]) {
    await page.goto(path);
    if (path === "/") {
      await page.getByRole("button", { name: "Colors", exact: true }).click();
      await page.getByText("What are those letters?").click();
      await expect(page.getByText("scrambled")).toBeVisible();
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect
      .soft(
        violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`),
        path,
      )
      .toEqual([]);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  const box = await page.locator("#colors").boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(640);
});

test("nothing overflows at any width", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect.soft(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("the navbar is easy to tap on the smallest phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/projects/quick-snip/");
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

test("social links show their logo, and a detail on hover", async ({
  page,
}) => {
  await page.goto("/");
  for (const { name, detail } of profile.socials) {
    const link = page.getByRole("link", { name });
    // An unknown logo name would leave an empty box.
    await expect
      .poll(() =>
        link
          .locator("use")
          .evaluate((use: SVGUseElement) => use.getBBox().width),
      )
      .toBeGreaterThan(15);
    const tip = page.getByText(detail, { exact: true });
    await expect(tip).toBeHidden();
    await link.hover();
    await expect(tip).toBeVisible();
  }
});
