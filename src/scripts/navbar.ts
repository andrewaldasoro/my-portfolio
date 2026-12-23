import { resolvePath, suggest } from "../lib/navigation";

const form = document.querySelector<HTMLFormElement>("#prompt");
const input = form?.querySelector("input");
const hint = form?.querySelector<HTMLElement>(".hint");

if (form && input && hint) {
  const paths: string[] = JSON.parse(form.dataset.paths ?? "[]");
  const update = () => {
    hint.textContent = suggest(location.pathname, input.value, paths);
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
    if (input.value.trim())
      location.assign(resolvePath(location.pathname, input.value));
  });
}
