// Typing "dog" anywhere but in a field opens the hidden game.
const SECRET = "dog";
let typed = "";

document.addEventListener("keydown", (event) => {
  const { target, key } = event;
  const writing =
    target instanceof Element && target.closest("input, select, textarea");
  if (writing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (key.length === 1) typed = (typed + key.toLowerCase()).slice(-3);
  if (typed !== SECRET) return;
  typed = "";
  if (location.pathname !== "/dog/") location.assign("/dog/");
});
