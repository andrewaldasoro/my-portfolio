import {
  createWorld,
  knock,
  knockAll,
  putBack,
  step,
  type World,
} from "../lib/loose-letters";

const stage = document.querySelector<HTMLElement>("#stage");
const picture = stage?.querySelector("pre");
const canvas = stage?.querySelector("canvas");
const toggle = document.querySelector<HTMLButtonElement>("#stage-toggle");
const ctx = canvas?.getContext("2d");

if (stage && picture && canvas && toggle && ctx) {
  const gravity = Number(stage.dataset.gravity);
  if (stage.dataset.ink === "address") writeWithAddress(picture);
  const art = picture.textContent;
  const columns = art.indexOf("\n");

  let world: World;
  let cell = 0;
  let last = 0;
  let running = false;

  const build = () => {
    // Measured from the text, so both match whatever font the system has.
    cell = picture.offsetWidth / columns;
    const { clientWidth: width, clientHeight: height } = stage;
    canvas.width = Math.round(width * devicePixelRatio);
    canvas.height = Math.round(height * devicePixelRatio);
    world = createWorld(art, { cell, width, height, gravity });
    draw();
    describe();
    stage.dataset.ready = "";
  };

  const draw = () => {
    const ratio = devicePixelRatio;
    const { fontFamily, color } = getComputedStyle(picture);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.font = `800 ${cell * 1.6}px ${fontFamily}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const { char, x, y, angle } of world.letters) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }
  };

  const describe = () => {
    const loose = world.letters.some((letter) => letter.loose);
    const state = loose ? "loose" : "whole";
    if (stage.dataset.state === state) return;
    stage.dataset.state = state;
    toggle.textContent = loose ? "Put it back together" : "Knock it all down";
  };

  const frame = (now: number) => {
    step(world, (now - last) / 1000);
    last = now;
    draw();
    describe();
    running = !world.resting;
    if (running) requestAnimationFrame(frame);
  };

  const wake = () => {
    describe();
    if (running || world.resting) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  };

  toggle.addEventListener("click", () => {
    if (stage.dataset.state === "loose") putBack(world);
    else knockAll(world);
    wake();
  });

  let previous: { x: number; y: number; time: number } | undefined;
  const at = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect();
    return {
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      time: event.timeStamp,
    };
  };
  stage.addEventListener("pointermove", (event) => {
    const point = at(event);
    const from = previous ?? point;
    previous = point;
    const time = Math.max(point.time - from.time, 8) / 1000;
    const vx = ((point.x - from.x) / time) * 0.5;
    const vy = ((point.y - from.y) / time) * 0.5;
    if (vx === 0 && vy === 0) return;
    // A fast move skips over letters: touch everything along the way.
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    const stops = Math.min(Math.ceil(distance / cell), 40);
    for (let i = 1; i <= stops; i++) {
      const part = i / stops;
      const x = from.x + (point.x - from.x) * part;
      const y = from.y + (point.y - from.y) * part;
      knock(world, x, y, cell * 0.8, vx / stops, vy / stops);
    }
    wake();
  });
  stage.addEventListener("pointerleave", () => {
    previous = undefined;
  });
  stage.addEventListener("pointerdown", (event) => {
    previous = at(event);
    knock(world, previous.x, previous.y, cell * 3, 0, -350);
    wake();
  });

  let width = 0;
  new ResizeObserver(() => {
    // Only the width changes the picture. Phones change the height all the time.
    if (stage.clientWidth === width) return;
    width = stage.clientWidth;
    build();
  }).observe(stage);

  // A hint that these letters are not as firm as they look.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    setTimeout(() => {
      if (stage.dataset.state !== "whole") return;
      const letter = world.letters[Math.floor(world.letters.length * 0.6)];
      if (letter) knock(world, letter.x, letter.y, 1, 90, -120);
      wake();
    }, 1500);
}

/** Replaces the letters of the picture with those of the missing address. */
function writeWithAddress(picture: HTMLElement) {
  let address = location.pathname;
  try {
    address = decodeURI(address);
  } catch {
    // Not valid text once decoded: use it as it was typed.
  }
  const ink = [...address.toUpperCase().replace(/[\s/]/g, "")];
  if (ink.length === 0) return;
  let used = 0;
  picture.textContent = picture.textContent.replace(
    /\S/g,
    () => ink[used++ % ink.length] ?? "",
  );
}
