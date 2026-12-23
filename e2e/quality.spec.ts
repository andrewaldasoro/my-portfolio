import AxeBuilder from "@axe-core/playwright";
import { profile } from "../src/data/profile";
import { projects } from "../src/data/projects";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404/ });

const pages = [
  "/",
  "/projects/",
  "/format-text/",
  "/offline/",
  "/dog/",
  "/nope/",
  ...projects.map((project) => `/projects/${project.slug}/`),
];

for (const path of pages)
  test(`${path} is accessible and has no dead links`, async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`),
    ).toEqual([]);

    const links = await page
      .locator("a[href^='/']")
      .evaluateAll((all) => all.map((a) => a.getAttribute("href") as string));
    for (const href of new Set(links))
      expect((await request.get(href)).status(), href).toBe(200);
  });

test("every social link shows its logo", async ({ page }) => {
  await page.goto("/");
  for (const { name } of profile.socials) {
    const logo = page.getByRole("link", { name }).locator("svg");
    await expect(logo).toBeVisible();
    // An unknown logo name would leave an empty box.
    await expect
      .poll(() =>
        logo
          .locator("use")
          .evaluate((use: SVGUseElement) => use.getBBox().width),
      )
      .toBeGreaterThan(15);
  }
});
