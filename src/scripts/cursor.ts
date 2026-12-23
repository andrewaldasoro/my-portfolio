/** Time for the cursor to cover most of the distance to the pointer, in ms. */
const LAG = 45;

if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const root = document.documentElement;
  const cursor = document.createElement("div");
  cursor.id = "cursor";
  cursor.hidden = true;
  document.body.append(cursor);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let [x, y, targetX, targetY] = [0, 0, 0, 0];
  let frame = 0;
  let last = 0;

  const move = (now: number) => {
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp((last - now) / LAG);
    last = now;
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    const settled = Math.hypot(targetX - x, targetY - y) < 0.1;
    cursor.style.translate = `${x}px ${y}px`;
    frame = settled ? 0 : requestAnimationFrame(move);
  };

  const show = (visible: boolean) => {
    cursor.hidden = !visible;
    root.classList.toggle("custom-cursor", visible);
  };

  document.addEventListener("pointermove", (event) => {
    const target = event.target as Element;
    // The palette is drawn above everything, so it keeps the native cursor.
    if (event.pointerType !== "mouse" || target.closest?.("[popover]"))
      return show(false);

    targetX = event.clientX;
    targetY = event.clientY;
    if (cursor.hidden) {
      [x, y] = [targetX, targetY];
      show(true);
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(move);
    }
  });

  document.addEventListener("pointerover", (event) => {
    const target = event.target as Element;
    const text = target.closest("[data-cursor=text]");
    if (text) {
      cursor.dataset.state = "text";
      cursor.style.height = getComputedStyle(text).fontSize;
    } else {
      cursor.dataset.state = target.closest("a, button, select, label")
        ? "pointer"
        : "";
      cursor.style.height = "";
    }
  });

  root.addEventListener("pointerleave", () => show(false));
}
