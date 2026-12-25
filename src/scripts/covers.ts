import { createEngraver, type View } from "./engraver";

/** Loaded when a project is first pointed at, so more projects cost nothing. */
const files = import.meta.glob<string>("../covers/*.glsl", {
  eager: true,
  query: "?url",
  import: "default",
});

/** As solid as the still covers, see ProjectArt.astro. */
const PAPER = 0.22;
/** How long a frame may take, on average, before the covers stay still. */
const SLOW_MS = 40;
const FRAMES_TO_JUDGE = 20;

interface Cover extends View {
  file: string | undefined;
  art: HTMLElement;
  canvas: HTMLCanvasElement | null;
  /** Where it is turning to. */
  to: { yaw: number; pitch: number; hover: number };
  settled: boolean;
}

const covers: Cover[] = [];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let engraver: ReturnType<typeof createEngraver> | undefined;
let frame = 0;
let last = 0;
let frames = 0;
let spent = 0;

const between = (n: number) => Math.max(-1, Math.min(1, n));

/** Back to the image, which is under the canvas. */
function rest(cover: Cover) {
  cover.canvas?.remove();
  cover.canvas = null;
  cover.art.classList.remove("live");
  cover.yaw = cover.pitch = cover.hover = cover.time = 0;
  cover.settled = true;
}

function giveUp() {
  engraver = null;
  for (const cover of covers) rest(cover);
}

function draw(cover: Cover, sharp: boolean) {
  const { clientWidth: width, clientHeight: height } = cover.art;
  if (!engraver || !width) return;
  const ratio = Math.min(devicePixelRatio, 2);
  const ink =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--color")
      .trim() === "#ffffff"
      ? 1
      : 0;
  const result = engraver.draw(
    cover,
    { width, height, ratio: sharp ? ratio * 1.5 : ratio },
    ink,
    PAPER,
  );
  cover.canvas ??= cover.art.appendChild(document.createElement("canvas"));
  const { canvas } = cover;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.imageSmoothingQuality = "high";
  context.drawImage(result, 0, 0, canvas.width, canvas.height);
  cover.art.classList.add("live");
}

/** Returns whether it needs another frame. */
function turn(cover: Cover, seconds: number): boolean {
  if (cover.settled || !cover.model || !engraver) return false;
  const ready = engraver.ready(cover.model);
  if (ready === undefined) return true;
  if (!ready) {
    giveUp();
    return false;
  }
  const { to } = cover;
  const step = 1 - Math.exp(-seconds * 8);
  cover.yaw += (to.yaw - cover.yaw) * step;
  cover.pitch += (to.pitch - cover.pitch) * step;
  cover.hover += (to.hover - cover.hover) * step;
  if (to.hover) cover.time += seconds;
  const left =
    Math.abs(to.yaw - cover.yaw) +
    Math.abs(to.pitch - cover.pitch) +
    Math.abs(to.hover - cover.hover);
  cover.settled = !to.hover && left < 0.004;
  draw(cover, cover.settled);
  frames++;
  return !cover.settled;
}

function loop(now: number) {
  const elapsed = now - last;
  last = now;
  // The first frames include preparing the drawing.
  if (frames > 3) spent += elapsed;
  if (frames > FRAMES_TO_JUDGE) {
    if (spent / (frames - 3) > SLOW_MS) return giveUp();
    frames = spent = 0;
  }
  const busy = covers.filter((cover) =>
    turn(cover, Math.min(elapsed / 1000, 0.05)),
  );
  frame = busy.length > 0 ? requestAnimationFrame(loop) : 0;
}

function wake(cover: Cover, to: Cover["to"]) {
  if (reducedMotion.matches) return;
  // Nothing is prepared for those who never point at a project.
  if (engraver === undefined) engraver = createEngraver();
  if (!engraver) return;
  cover.to = to;
  cover.settled = false;
  if (cover.model) start();
  else load(cover);
}

/** Without its model, the cover stays an image. */
async function load(cover: Cover) {
  const { file } = cover;
  if (!file) return;
  cover.file = undefined; // Once.
  const response = await fetch(file).catch(() => null);
  if (!response?.ok) return;
  cover.model = await response.text();
  start();
}

function start() {
  if (frame) return;
  last = performance.now();
  frames = spent = 0;
  frame = requestAnimationFrame(loop);
}

for (const art of document.querySelectorAll<HTMLElement>("[data-cover]")) {
  const cover: Cover = {
    model: "",
    file: files[`../covers/${art.dataset.cover}.glsl`],
    art,
    canvas: null,
    yaw: 0,
    pitch: 0,
    hover: 0,
    time: 0,
    to: { yaw: 0, pitch: 0, hover: 0 },
    settled: true,
  };
  covers.push(cover);

  // The whole cell of a project is its link. Its own page has only the frame.
  const area = art.closest<HTMLElement>("[data-turns]") ?? art;
  area.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const box = art.getBoundingClientRect();
    const x = between(((event.clientX - box.left) / box.width) * 2 - 1);
    const y = between(((event.clientY - box.top) / box.height) * 2 - 1);
    wake(cover, { yaw: -0.75 * x, pitch: 0.22 * y, hover: 1 });
  });
  area.addEventListener("focusin", ({ target }) => {
    if (target instanceof Element && target.matches(":focus-visible"))
      wake(cover, { yaw: -0.4, pitch: 0, hover: 1 });
  });
  for (const end of ["pointerleave", "focusout"])
    area.addEventListener(end, () => {
      if (!cover.settled) wake(cover, { yaw: 0, pitch: 0, hover: 0 });
    });
  new ResizeObserver(() => {
    if (cover.settled) rest(cover);
  }).observe(art);
}

document.addEventListener("themechange", () => {
  for (const cover of covers)
    if (cover.canvas && cover.settled) draw(cover, true);
});
