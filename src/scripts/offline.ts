// Not during development, where it would hide a stopped server.
if (import.meta.env.PROD && "serviceWorker" in navigator)
  addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Without it, the browser shows its own offline page.
    });
  });
