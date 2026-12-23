import source from "../scripts/service-worker.js?raw";

// A new version on every build makes browsers refresh their offline page.
export const GET = () =>
  new Response(`const VERSION = "${Date.now()}";\n${source}`, {
    headers: { "Content-Type": "text/javascript" },
  });
