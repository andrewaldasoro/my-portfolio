import { resolvePath, suggest } from "../lib/navigation";

const form = document.querySelector<HTMLFormElement>("#prompt");
const input = form?.querySelector("input");
const hint = form?.querySelector<HTMLElement>(".hint");

if (form && input && hint) {
  const paths: string[] = JSON.parse(form.dataset.paths ?? "[]");
  // The page's place in the site, which is not its address on the 404 page.
  const base = form.dataset.base ?? "/";
  const update = () => {
    const suggestion = suggest(base, input.value, paths);
    // The typed part only takes up space: the input shows it already.
    const typed = document.createElement("span");
    typed.textContent = suggestion.slice(0, input.value.length);
    const rest = document.createElement("i");
    rest.textContent = suggestion.slice(input.value.length);
    hint.replaceChildren(typed, rest);
  };

  input.addEventListener("input", update);

  input.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && !event.shiftKey && hint.textContent) {
      event.preventDefault();
      input.value = hint.textContent;
      update();
    } else if (event.key === "Escape") {
      hint.textContent = "";
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (input.value.trim()) location.assign(resolvePath(base, input.value));
  });
}
