import amplify from "@aws-amplifygen3/adapter-astro";
import { defineConfig } from "astro/config";

/**
 * Amplify ignores the 404 page of a static site. As a "server" with every page
 * built in advance, its only function answers the addresses that do not exist.
 */
const forAmplify = {
  output: "server",
  adapter: amplify(),
  integrations: [
    {
      name: "all-pages-static",
      hooks: {
        "astro:route:setup": ({ route }) => {
          route.prerender = true;
        },
      },
    },
  ],
};

export default defineConfig({
  ...(process.env.DEPLOY_TO === "amplify" ? forAmplify : {}),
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
