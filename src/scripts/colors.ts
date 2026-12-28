import { randomColor, readableText, toneOf } from "../lib/color";
import { applySavedTheme } from "../lib/theme-init";

const root = document.documentElement;
const undo = document.querySelector<HTMLButtonElement>("#undo");
const own = document.querySelector<HTMLInputElement>("#own-color");
const swatches = document.querySelectorAll<HTMLElement>(".swatch");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let current = readColor();
const history: string[] = [];
let spreading: Animation | undefined;

function readColor() {
  return getComputedStyle(root).getPropertyValue("--background-color").trim();
}

/** Shows which color is in use. */
function mark() {
  for (const swatch of swatches)
    swatch.ariaPressed = String(swatch.dataset.color === current);
  if (own) own.value = current;
  if (undo) undo.disabled = history.length === 0;
}

function paint(color: string) {
  root.style.setProperty("--background-color", color);
  root.style.setProperty("--color", readableText(color));
  document.dispatchEvent(new Event("themechange"));
}

/** Changes the color, spreading it from `source` when there is one. */
function change(color: string, source?: Element) {
  current = color;
  try {
    localStorage.setItem("background-color", color);
  } catch {
    // Storage is blocked: the color lasts until the next page.
  }
  mark();
  // The sky of Lucas's game comes first until the run ends.
  if (root.classList.contains("sky")) return;
  if (source && !reducedMotion.matches) spread(color, source);
  paint(color);
}

/**
 * Grows a circle of the new color behind the page. A view transition would
 * ignore the clicks of anyone trying several colors in a row.
 */
function spread(color: string, source: Element) {
  const box = source.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  if (!spreading) root.style.backgroundColor = readColor();
  root.classList.add("spreading");

  const circle = document.createElement("div");
  circle.className = "spread";
  circle.style.background = color;
  document.body.append(circle);
  const at = `at ${x}px ${y}px`;
  const animation = circle.animate(
    { clipPath: [`circle(0 ${at})`, `circle(${radius}px ${at})`] },
    { duration: 600, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
  );
  spreading = animation;
  animation.onfinish = () => {
    // The newest circle covers the older ones, so it cleans up for all.
    if (spreading !== animation) return;
    spreading = undefined;
    root.style.backgroundColor = "";
    getComputedStyle(root).backgroundColor; // Applies it without a fade.
    root.classList.remove("spreading");
    for (const old of document.querySelectorAll(".spread")) old.remove();
  };
}

function choose(color: string, source?: Element) {
  // The game may have left its sky on the page: any color can replace it.
  if (color === current && color === readColor()) return;
  if (color !== current) history.push(current);
  change(color, source);
}

for (const swatch of swatches)
  swatch.addEventListener("click", () =>
    choose(swatch.dataset.color ?? current, swatch),
  );

const surprise = document.querySelector<HTMLElement>("#surprise");
surprise?.addEventListener("click", () =>
  choose(randomColor(toneOf(current)), surprise),
);

undo?.addEventListener("click", () => {
  // After a run of Lucas, the first thing to undo is his sky.
  const color = readColor() === current ? history.pop() : current;
  if (color) change(color, undo);
  // A disabled button loses the focus: hand it to the closest one.
  if (undo.disabled) surprise?.focus({ preventScroll: true });
});

// Dragging inside the browser's picker reports every color on the way.
let dragging = false;
own?.addEventListener("input", () => {
  if (dragging) change(own.value);
  else choose(own.value);
  dragging = true;
});
own?.addEventListener("change", () => {
  dragging = false;
});

/** Catches up with a color chosen on another page while this one waited. */
function refresh() {
  if ("fixedTheme" in root.dataset) return;
  paint(current); // For when nothing is saved.
  applySavedTheme();
  current = readColor();
  mark();
  document.dispatchEvent(new Event("themechange"));
}

// Painted, but neither chosen nor saved.
document.addEventListener("sky", (event) => {
  paint((event as CustomEvent<string>).detail);
  if (undo) undo.disabled = false;
});
document.addEventListener("prerenderingchange", refresh);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refresh();
});

mark();
