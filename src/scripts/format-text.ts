import { convertString, type SentenceCase } from "../lib/sentence-case";

const form = document.querySelector<HTMLFormElement>("#format-text");
const style = form?.querySelector("select");
const text = form?.querySelector("textarea");
const output = form?.querySelector("output");

if (form && style && text && output) {
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", () => {
    output.value = convertString(text.value, style.value as SentenceCase);
  });
}
