import amplify from "@aws-amplifygen3/adapter-astro";
import { defineConfig, fontProviders } from "astro/config";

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
  // The same letters on every device. "system-ui" makes Astro resize the fonts
  // of phones and computers to match, so the page barely moves when it arrives.
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Inter Tight",
      cssVariable: "--font",
      fallbacks: ["system-ui"],
      options: {
        variants: [
          {
            src: ["./src/assets/fonts/inter-tight.woff2"],
            weight: "400 800",
            style: "normal",
            // What the file holds: see the README beside it.
            unicodeRange: [
              "U+20-7E",
              "U+A9",
              "U+B0",
              "U+B7",
              "U+D7",
              "U+E9",
              "U+F1",
              "U+2013-2014",
              "U+2018-2019",
              "U+201C-201D",
              "U+2026",
              "U+2190-2193",
            ],
          },
        ],
      },
    },
  ],
  vite: {
    build: {
      // Scripts are small: one request per page beats a shared file.
      assetsInlineLimit: (file) => file.includes("astro_type_script"),
    },
  },
});
