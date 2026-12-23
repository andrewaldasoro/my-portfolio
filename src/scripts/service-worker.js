// Shows /offline/ when a page cannot load. Everything else uses the network.
// `VERSION` is added by src/pages/sw.js.ts.
const CACHE = `offline-${VERSION}`;
const FILES = /\/(?:_astro\/[\w.-]+\.js|icons\.svg|favicon\.svg)/g;
// Servers may vary the response by headers that do not matter here.
const ANY = { ignoreVary: true };

async function install() {
  const page = await fetch("/offline/", { cache: "reload" });
  if (!page.ok) throw new Error("The offline page is missing");
  const files = new Set((await page.clone().text()).match(FILES));
  const cache = await caches.open(CACHE);
  await Promise.all([cache.put("/offline/", page), cache.addAll([...files])]);
  await self.skipWaiting();
}

async function activate() {
  for (const name of await caches.keys())
    if (name.startsWith("offline-") && name !== CACHE)
      await caches.delete(name);
  // Requests the page while this worker starts, so it adds no delay.
  await self.registration.navigationPreload?.enable();
  await self.clients.claim();
}

async function openPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    return (await caches.match("/offline/", ANY)) ?? Response.error();
  }
}

async function openFile(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(request, ANY)) ?? Response.error();
  }
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== location.origin) return;
  if (request.mode === "navigate") event.respondWith(openPage(event));
  else if (pathname.match(FILES)) event.respondWith(openFile(request));
});
