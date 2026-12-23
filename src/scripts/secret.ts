// Typing one of these anywhere but in a field opens the hidden game.
const SECRETS = ["lucas", "dog"];
let typed = "";

document.addEventListener("keydown", (event) => {
  const { target, key } = event;
  const writing =
    target instanceof Element && target.closest("input, select, textarea");
  if (writing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (key.length === 1) typed = (typed + key.toLowerCase()).slice(-5);
  if (!SECRETS.some((secret) => typed.endsWith(secret))) return;
  typed = "";
  if (location.pathname !== "/lucas/") location.assign("/lucas/");
});

export {};
