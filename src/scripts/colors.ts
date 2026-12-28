import { randomColor, readableText, type Tone, toneOf } from "../lib/color";
import { activeTone, type Mode, type Theme, withColor } from "../lib/theme";
import { applySavedTheme } from "../lib/theme-init";

interface Look {
  theme: Theme;
  /** The color of a page that has its own, until the visitor chooses one. */
  fixed?: string;
}

const root = document.documentElement;
const undo = document.querySelector<HTMLButtonElement>("#undo");
const own = document.querySelector<HTMLInputElement>("#own-color");
const modes = document.querySelectorAll<HTMLElement>("[data-mode]");
const swatches = document.querySelectorAll<HTMLElement>(".swatch");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const systemDark = matchMedia("(prefers-color-scheme: dark)");

let current: Look = { theme: applySavedTheme() };
if ("fixedTheme" in root.dataset) current.fixed = readColor();
const history: Look[] = [];
let spreading: Animation | undefined;

function readColor() {
  return getComputedStyle(root).getPropertyValue("--background-color").trim();
}

const system = (): Tone => (systemDark.matches ? "dark" : "light");
const tone = () => activeTone(current.theme, system());
/** The color of the page. The sky of Lucas's game may cover it. */
const color = () => current.fixed ?? current.theme[tone()];

/** Shows what is in use, and offers the colors that go with it. */
function mark() {
  for (const button of modes)
    button.ariaPressed = String(button.dataset.mode === current.theme.mode);
  for (const swatch of swatches) {
    const { color: offered = "" } = swatch.dataset;
    swatch.hidden = toneOf(offered) !== tone();
    swatch.ariaPressed = String(offered === color());
  }
  if (own) own.value = color();
  if (undo) undo.disabled = history.length === 0;
}

function paint(color: string) {
  root.style.setProperty("--background-color", color);
  root.style.setProperty("--color", readableText(color));
  root.style.setProperty("color-scheme", toneOf(color));
  document.dispatchEvent(new Event("themechange"));
}

/** Shows the current look, spreading it from `source` when there is one. */
function show(source?: Element) {
  mark();
  // The sky of Lucas's game comes first until the run ends.
  if (root.classList.contains("sky")) return;
  if (source && !reducedMotion.matches && color() !== readColor())
    spread(color(), source);
  paint(color());
}

function change(look: Look, source?: Element) {
  current = look;
  try {
    localStorage.setItem("theme", JSON.stringify(look.theme));
  } catch {
    // Storage is blocked: the look lasts until the next page.
  }
  show(source);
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

function choose(theme: Theme, source?: Element) {
  const isNew = JSON.stringify({ theme }) !== JSON.stringify(current);
  if (isNew) history.push(current);
  // The game may have left its sky on the page: any color can replace it.
  else if (color() === readColor()) return;
  change({ theme }, source);
}

for (const button of modes)
  button.addEventListener("click", () =>
    choose({ ...current.theme, mode: button.dataset.mode as Mode }, button),
  );

const chooseColor = (color: string, source: Element) =>
  choose(withColor(current.theme, color, system()), source);

for (const swatch of swatches)
  swatch.addEventListener("click", () =>
    chooseColor(swatch.dataset.color ?? color(), swatch),
  );

const surprise = document.querySelector<HTMLElement>("#surprise");
surprise?.addEventListener("click", () =>
  chooseColor(randomColor(tone()), surprise),
);

undo?.addEventListener("click", () => {
  // After a run of Lucas, the first thing to undo is his sky.
  const look = readColor() === color() ? history.pop() : current;
  if (look) change(look, undo);
  // A disabled button loses the focus: hand it to the closest one.
  if (undo.disabled) surprise?.focus({ preventScroll: true });
});

// Dragging inside the browser's picker reports every color on the way. Each
// one replaces the last, so passing by the other mode leaves nothing behind.
let before: Theme | undefined;
own?.addEventListener("input", () => {
  const theme = withColor(before ?? current.theme, own.value, system());
  if (before) change({ theme });
  else {
    before = current.theme;
    choose(theme);
  }
});
own?.addEventListener("change", () => {
  before = undefined;
});

/** Catches up with a theme chosen on another page while this one waited. */
function refresh() {
  current = { ...current, theme: applySavedTheme(current.theme) };
  mark();
  paint(color());
}

// Painted, but neither chosen nor saved.
document.addEventListener("sky", (event) => {
  paint((event as CustomEvent<string>).detail);
  if (undo) undo.disabled = false;
});
systemDark.addEventListener("change", () => show());
document.addEventListener("prerenderingchange", refresh);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refresh();
});

mark();
