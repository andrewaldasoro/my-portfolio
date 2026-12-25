import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "check-dist-"));
});
afterEach(() => rmSync(dir, { recursive: true }));

const check = (html: string) => {
  writeFileSync(join(dir, "404.html"), html);
  return spawnSync("node", ["scripts/check-dist.mjs", dir], {
    encoding: "utf8",
  }).stderr;
};
const page = readFileSync("dist/index.html", "utf8");

it("accepts a title made of several elements", () => {
  expect(check(page)).toBe("");
});

it("refuses a page with an empty title", () => {
  const empty = page.replace(/(<h1[^>]*>)[\s\S]*?(<\/h1>)/, "$1$2");
  expect(check(empty)).toContain("has no h1");
});
