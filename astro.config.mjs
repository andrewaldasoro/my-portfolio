import amplify from "@aws-amplifygen3/adapter-astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://andrewaldasoro.com",
  // Only adds what Amplify needs to serve the same static pages, 404 included.
  adapter: process.env.DEPLOY_TO === "amplify" ? amplify() : undefined,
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
