import { test as base, expect } from "@playwright/test";

/** Fails any test whose page throws or logs an error. */
export const test = base.extend<{ allowErrors: RegExp; guard: undefined }>({
  /** Messages a test expects, such as the browser reporting a 404. */
  allowErrors: [/^$/, { option: true }],
  guard: [
    async ({ page, allowErrors }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use(undefined);
      expect(errors.filter((text) => !allowErrors.test(text))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
