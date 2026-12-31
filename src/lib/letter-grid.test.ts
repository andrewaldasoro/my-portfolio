import { expect, it } from "vitest";
import { profile } from "../data/profile";
import { LETTERS, letterGrid } from "./letter-grid";

it("centers as many letters as fit", () => {
  expect(letterGrid(300, 90, 30)).toEqual({
    columns: 10,
    rows: 3,
    startX: 15,
    startY: 15,
  });
  expect(letterGrid(310, 100, 30)).toEqual({
    columns: 10,
    rows: 3,
    startX: 20,
    startY: 20,
  });
});

it("uses the letters of the name, as the menu of colors says", () => {
  expect(LETTERS).toBe(profile.name.toUpperCase().replace(" ", ""));
});

it("has no letters without space", () => {
  expect(letterGrid(0, 0, 30)).toMatchObject({ columns: 0, rows: 0 });
});
