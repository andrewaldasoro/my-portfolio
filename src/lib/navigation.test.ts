import { describe, expect, it } from "vitest";
import { resolvePath, suggest } from "./navigation";

const paths = ["/", "/projects/", "/projects/quick-snip/", "/format-text/"];

describe("resolvePath", () => {
  it.each([
    ["/", "projects", "/projects/"],
    ["/projects/", "quick-snip", "/projects/quick-snip/"],
    ["/projects/quick-snip/", "../..", "/"],
    ["/format-text/", "../../projects", "/projects/"],
    ["/projects/", "..", "/"],
    ["/", "..", "/"],
    ["/projects/", "/format-text", "/format-text/"],
    ["/projects/", "//format-text//", "/format-text/"],
    ["/projects/", "./quick-snip", "/projects/quick-snip/"],
    ["/projects/", "/", "/"],
    ["/", " Projects ", "/projects/"],
    ["/", "a?b#c", "/a%3Fb%23c/"],
  ])("from %s, %s goes to %s", (current, input, expected) => {
    expect(resolvePath(current, input)).toBe(expected);
  });
});

describe("suggest", () => {
  it.each([
    ["/", "pro", "projects"],
    ["/", "PRO", "PROjects"],
    ["/projects/", "qui", "quick-snip"],
    ["/", "projects/q", "projects/quick-snip"],
    ["/projects/", "../for", "../format-text"],
    ["/projects/", "/for", "/format-text"],
    ["/", "projects", ""],
    ["/", "zzz", ""],
    ["/", "", ""],
    ["/projects/", "..", ""],
  ])("from %s, %s suggests %s", (current, input, expected) => {
    expect(suggest(current, input, paths)).toBe(expected);
  });
});
