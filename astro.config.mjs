import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://andrewaldasoro.com",
  // "always" makes Astro answer /nope with its own 404 page instead of ours.
  trailingSlash: "ignore",
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
  vite: {
    build: {
      // Scripts are small: one request per page beats a shared file.
      assetsInlineLimit: (file) => file.includes("astro_type_script"),
    },
  },
});
