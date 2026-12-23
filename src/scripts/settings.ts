import { randomColor, readableText } from "../lib/color";
import { applySavedTheme } from "../lib/theme-init";

const dialog = document.querySelector<HTMLDialogElement>("#settings");

document
  .querySelector("#settings-button")
  ?.addEventListener("click", () => dialog?.showModal());

dialog?.addEventListener("click", (event) => {
  // Only the area around the dialog's content reports the dialog itself.
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  const inside =
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  if (!inside) dialog.close();
});

document.querySelector("#change-color")?.addEventListener("click", () => {
  const background = randomColor();
  const { style } = document.documentElement;
  style.setProperty("--background-color", background);
  style.setProperty("--color", readableText(background));
  document.dispatchEvent(new Event("themechange"));
  try {
    localStorage.setItem("background-color", background);
  } catch {
    // Storage is blocked: the color lasts until the next page.
  }
});

/** Catches up with a color chosen on another page while this one waited. */
function refreshTheme() {
  if ("fixedTheme" in document.documentElement.dataset) return;
  applySavedTheme();
  document.dispatchEvent(new Event("themechange"));
}

document.addEventListener("prerenderingchange", refreshTheme);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refreshTheme();
});
