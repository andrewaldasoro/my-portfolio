import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://andrewaldasoro.com",
  trailingSlash: "always",
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
});
