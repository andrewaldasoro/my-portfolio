import type { Page } from "@playwright/test";

/** How many dots of a canvas have something drawn on them. */
export const ink = (page: Page, selector: string) =>
  page.evaluate((canvasSelector) => {
    const canvas = document.querySelector<HTMLCanvasElement>(canvasSelector);
    const data = canvas
      ?.getContext("2d")
      ?.getImageData(0, 0, canvas.width, canvas.height).data;
    return data?.filter((value, i) => i % 4 === 3 && value > 0).length;
  }, selector);
