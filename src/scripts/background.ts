import type { BackgroundMessage } from "./background.worker";

/** Draws the letters from a worker, so the page's own thread stays free. */
function start() {
  const canvas = document.createElement("canvas");
  if (!("transferControlToOffscreen" in canvas)) return;
  canvas.className = "letters";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const worker = new Worker(
    new URL("./background.worker.ts", import.meta.url),
    { type: "module" },
  );
  const send = (message: BackgroundMessage, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);
  const stop = () => {
    worker.terminate();
    canvas.remove();
  };
  worker.onmessage = stop; // Its only message is "unsupported".
  worker.onerror = stop;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const size = () => ({
    width: canvas.clientWidth,
    height: canvas.clientHeight,
    ratio: Math.min(devicePixelRatio, 2),
  });
  const shade = () => {
    // The color that was set: the computed one may still be fading.
    const { style } = document.documentElement;
    // Faint ink of the same color as the text, which shows on every background.
    return style.getPropertyValue("--color").trim() === "#ffffff" ? 1 : 0;
  };
  const animate = () => !document.hidden && !reducedMotion.matches;

  const offscreen = canvas.transferControlToOffscreen();
  send({ canvas: offscreen, ...size(), shade: shade(), animate: animate() }, [
    offscreen,
  ]);

  new ResizeObserver(() => send(size())).observe(canvas);
  document.addEventListener("themechange", () => send({ shade: shade() }));
  const updateMotion = () => send({ animate: animate() });
  document.addEventListener("visibilitychange", updateMotion);
  reducedMotion.addEventListener("change", updateMotion);
}

// The page comes first: wait until it has loaded.
if (document.readyState === "complete") start();
else addEventListener("load", start, { once: true });
