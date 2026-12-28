import { BODY, COAT, LEGS, LOW_BODY, LOW_LEGS, WAG } from "../lib/lucas";
import { BIRD, BONE, FLOCK, INK } from "../lib/obstacles";
import { pixelText } from "../lib/pixel-font";
import {
  createGame,
  DOG,
  DOT,
  duck,
  type Game,
  GROUND,
  isLow,
  jump,
  score,
  step,
} from "../lib/runner";
import { blend, skyAt } from "../lib/sky";

/** A press this soon after losing was meant as a jump. */
const RESTART_DELAY = 500;
/** How many seconds the page takes to turn to day. */
const MORNING = 1.5;

const button = document.querySelector<HTMLButtonElement>("#runner");
const canvas = button?.querySelector("canvas");
const label = button?.querySelector<HTMLElement>(".label");
const jumpButton = document.querySelector<HTMLButtonElement>("#jump");
const fullButton = document.querySelector<HTMLButtonElement>("#full");
const box = document.querySelector<HTMLElement>("#game");
const duckButton = document.querySelector<HTMLButtonElement>("#duck");
const result = document.querySelector<HTMLElement>("#result");
const pointsText = document.querySelector<HTMLElement>("#points");
const bestText = document.querySelector<HTMLElement>("#best");
const ctx = canvas?.getContext("2d");

if (
  button &&
  canvas &&
  ctx &&
  label &&
  jumpButton &&
  duckButton &&
  fullButton &&
  box &&
  result &&
  pointsText &&
  bestText
) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let game: Game = createGame(canvas.clientWidth);
  let last = 0;
  let endedAt = 0;
  let best = readBest();
  /** The color of the page when this run began. */
  let before = "";
  /** The score to beat in this run. */
  let target = best;
  bestText.textContent = String(best);

  const root = document.documentElement;
  const pageColor = (name: string) =>
    getComputedStyle(root).getPropertyValue(name).trim();
  const isFull = () => box.classList.contains("full");
  const morning = () => Math.min(game.seconds / MORNING, 1);

  /** Asks for the page in the color of the sky. The visitor's stays saved. */
  const paintSky = () => {
    const color = blend(before, skyAt(game.seconds).color, morning());
    if (color === pageColor("--background-color")) return;
    document.dispatchEvent(new CustomEvent("sky", { detail: color }));
  };

  const draw = (now: number) => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = devicePixelRatio;
    const across = Math.round(width * ratio);
    const down = Math.round(height * ratio);
    if (canvas.width !== across || canvas.height !== down) {
      canvas.width = across;
      canvas.height = down;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = pageColor("--color");

    const ground = height - 14;
    const sky = skyAt(game.seconds);
    drawSky(ctx, width, ground, sky, morning());
    drawHills(ctx, width, ground, game.distance);
    ctx.fillRect(0, ground, width, 3);
    // Tufts of grass and pebbles make the speed visible.
    const start = -(game.distance % 230);
    for (let x = start; x < width; x += 230) {
      for (const [dx, h] of [
        [60, 5],
        [64, 8],
        [68, 6],
      ] as const)
        ctx.fillRect(x + dx, ground - h, 2, h);
      ctx.fillRect(x + 150, ground + 7, 14, 2);
      ctx.fillRect(x + 190, ground + 9, 6, 2);
    }

    // Wings stay up for those who prefer no motion.
    const wings = reducedMotion.matches ? 0 : Math.floor(now / 160) % 2;
    for (const { kind, x, y } of game.obstacles) {
      const bottom = ground - y;
      if (kind === "bird")
        drawDots(ctx, BIRD[wings] ?? BIRD[0], INK, x, bottom);
      else if (kind === "flock")
        FLOCK.forEach(([dx, dy], i) => {
          const rows = BIRD[(wings + i) % 2] ?? BIRD[0];
          drawDots(ctx, rows, INK, x + dx * DOT, bottom - dy * DOT);
        });
      else drawDots(ctx, GROUND[kind], INK, x, bottom + 2);
    }

    const onGround = game.height === 0;
    if (game.phase === "running" && onGround && !reducedMotion.matches)
      drawDust(ctx, ground, now);

    const points = score(game);
    // A treat every hundred points.
    if (game.phase === "running" && points >= 100 && points % 100 < 12) {
      const rise = points % 100;
      ctx.globalAlpha = 1 - rise / 12;
      drawDots(
        ctx,
        BONE,
        INK,
        DOG.x + DOG.width - ((BONE[0]?.length ?? 0) * DOT) / 2,
        ground - game.height - DOG.height - rise,
      );
      ctx.globalAlpha = 1;
    }
    drawLucas(ctx, game, ground - game.height, now, reducedMotion.matches);

    // Blinks at every hundred, like the machines at the arcade.
    const blink =
      game.phase === "running" &&
      !reducedMotion.matches &&
      points >= 100 &&
      points % 100 < 12 &&
      Math.floor(now / 200) % 2 === 1;
    // In full screen, the button to close it takes the corner.
    const right = width - (isFull() ? 64 : 16);
    // Both numbers must fit side by side on the narrowest phones.
    const size = right < 304 ? 2.5 : 3;
    drawScore(ctx, "SCORE", points, 16, "left", size, blink);
    const record = target > 0 && points > target;
    const label = record ? "NEW BEST" : "BEST";
    drawScore(ctx, label, Math.max(best, points), right, "right", size, false);

    if (pointsText.textContent !== String(points))
      pointsText.textContent = String(points);
  };

  const frame = (now: number) => {
    step(game, (now - last) / 1000);
    last = now;
    paintSky();
    // Ends any fade of the text, before the last drawing.
    if (game.phase !== "running") root.classList.remove("sky");
    draw(now);
    if (game.phase === "running") requestAnimationFrame(frame);
    else end(now);
  };

  const end = (now: number) => {
    endedAt = now;
    const points = score(game);
    const record = points > best;
    if (record) {
      best = points;
      bestText.textContent = String(best);
      saveBest(best);
    }
    setLow(false);
    show(
      "Play again: press Space or tap",
      record
        ? `${points}, your best so far. Good boy, Lucas!`
        : `${points}. Good boy, Lucas!`,
    );
  };

  const show = (text: string, outcome: string) => {
    button.dataset.phase = game.phase;
    label.textContent = text;
    result.textContent = outcome;
  };

  const press = () => {
    if (game.phase === "over") {
      if (performance.now() - endedAt < RESTART_DELAY) return;
      game = createGame(canvas.clientWidth);
      target = best;
    }
    const starting = game.phase === "ready";
    jump(game);
    if (!starting) return;
    before = pageColor("--background-color");
    root.classList.add("sky");
    show("Jump over things, duck under birds", "");
    last = performance.now();
    requestAnimationFrame(frame);
  };

  // A focused game would get an outline at the next key. Leaving the last
  // focused button also lets Space jump instead of pressing it.
  button.parentElement?.addEventListener("mousedown", (event) => {
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });

  const setLow = (low: boolean) => {
    duck(game, low);
    button.dataset.low = String(game.low);
  };

  for (const target of [button, jumpButton]) {
    target.addEventListener("pointerdown", (event) => {
      if (event.button === 0) press();
    });
    // Enter and screen readers click without a pointer.
    target.addEventListener("click", (event) => {
      if (event.detail === 0) press();
    });
  }

  /** Where the page was before the game filled it. */
  let scrolled = 0;
  /** Fills the page. The browser hides its own bars where it can. */
  const setFull = (full: boolean) => {
    if (full === isFull()) return;
    if (full) scrolled = scrollY;
    box.classList.toggle("full", full);
    const name = fullButton.querySelector("span");
    if (name) name.textContent = full ? "Close full screen" : "Full screen";
    // What is behind the game cannot be seen, so nothing should reach it.
    for (let el: Element = box; el !== document.body; ) {
      const parent = el.parentElement;
      if (!parent) break;
      for (const other of parent.children)
        if (other !== el && other instanceof HTMLElement) other.inert = full;
      el = parent;
    }
    if (full) return;
    scrollTo(0, scrolled);
    // Leaving ends the run: the next frame counts its score.
    if (game.phase === "running") game.phase = "over";
  };
  fullButton.addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen(); // Then the event below closes the game.
      return;
    }
    setFull(!isFull());
    // iPhones only allow it for videos, and any browser may refuse.
    if (isFull()) box.requestFullscreen?.().catch(() => {});
  });
  // Phones have their own ways to leave.
  document.addEventListener("fullscreenchange", () =>
    setFull(document.fullscreenElement === box),
  );

  // Low for as long as the finger stays down, wherever it slides.
  let finger: number | undefined;
  duckButton.addEventListener("pointerdown", (event) => {
    finger = event.pointerId;
    setLow(true);
  });
  for (const type of ["pointerup", "pointercancel"] as const)
    document.addEventListener(type, (event) => {
      if (event.pointerId !== finger) return;
      finger = undefined;
      setLow(false);
    });
  // A long press would open a menu on phones.
  duckButton.addEventListener("contextmenu", (event) => event.preventDefault());

  const isDuck = ({ code, target }: KeyboardEvent) =>
    code === "ArrowDown" ||
    (target === duckButton && (code === "Space" || code === "Enter"));
  const isJump = ({ code }: KeyboardEvent) =>
    code === "Space" || code === "ArrowUp";
  const isBusy = (target: EventTarget | null) =>
    target instanceof Element &&
    target.closest("input, select, textarea, button, [popover]") !== null &&
    ![button, jumpButton, duckButton].some((own) => own === target);

  document.addEventListener("keydown", (event) => {
    if (isBusy(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (isDuck(event)) {
      // The arrow scrolls the page when nobody is playing.
      if (game.phase !== "running") return;
      event.preventDefault();
      setLow(true);
    } else if (isJump(event)) {
      // Before the game, the arrow first scrolls back up to it.
      const scrolls = event.code === "ArrowUp" && scrollY > 0;
      if (scrolls && game.phase !== "running") return;
      event.preventDefault();
      if (!event.repeat) press();
    }
  });
  document.addEventListener("keyup", (event) => {
    if (isDuck(event)) setLow(false);
    // Releasing Space would also click the focused button.
    if (event.code === "Space" && !isBusy(event.target)) event.preventDefault();
  });
  // Keys released in another window are never heard.
  addEventListener("blur", () => setLow(false));

  new ResizeObserver(() => {
    game.width = canvas.clientWidth;
    draw(performance.now());
  }).observe(canvas);

  document.addEventListener("themechange", () => {
    if (game.phase !== "running") draw(performance.now());
  });

  // Lucas wags his tail while he waits.
  if (!reducedMotion.matches)
    setInterval(() => {
      if (game.phase === "ready" && !document.hidden) draw(performance.now());
    }, 250);
}

/** The sun by day, and the moon with its stars by night. */
function drawSky(
  ctx: CanvasRenderingContext2D,
  width: number,
  ground: number,
  { sun, moon }: { sun: number; moon: number },
  alpha: number,
) {
  const before = ctx.fillStyle;
  const size = 4;
  const half = (radius: number, y: number) =>
    Math.round(Math.sqrt(Math.max(radius ** 2 - y ** 2, 0)) / size) * size;
  /** A disc of squares. The moon misses the part another disc covers. */
  const disc = (height: number, radius: number, crescent: boolean) => {
    const x = Math.round(width * 0.62);
    const middle = Math.round(ground + radius - height * (ground - 74));
    for (let y = -radius; y < radius; y += size) {
      if (middle + y + size > ground) break;
      const side = half(radius, y + size / 2);
      const end = crescent ? Math.min(side, 12 - side) : side;
      if (end > -side) ctx.fillRect(x - side, middle + y, side + end, size);
    }
  };
  if (sun > 0) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffe681";
    disc(sun, 24, false);
  }
  if (moon > 0) {
    ctx.fillStyle = "#fff8ee";
    ctx.globalAlpha = moon * alpha;
    for (let i = 1; i <= 22; i++) {
      const star = i % 4 === 0 ? 3 : 2;
      ctx.fillRect(
        Math.round(((i * 0.618) % 1) * width),
        Math.round(66 + ((i * i * 0.271) % 1) * (ground - 146)),
        star,
        star,
      );
    }
    ctx.globalAlpha = alpha;
    disc(moon, 24, true);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = before;
}

/** Two rows of hills. The far one passes more slowly. */
function drawHills(
  ctx: CanvasRenderingContext2D,
  width: number,
  ground: number,
  distance: number,
) {
  for (const [speed, height, length, alpha] of [
    [0.08, 74, 130, 0.08],
    [0.2, 40, 75, 0.12],
  ] as const) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, ground);
    for (let x = 0; x <= width + 8; x += 8) {
      const wave = Math.sin((x + distance * speed) / length);
      ctx.lineTo(x, ground - height * (0.6 + 0.4 * wave));
    }
    ctx.lineTo(width + 8, ground);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Puffs of dust behind the paws. */
function drawDust(ctx: CanvasRenderingContext2D, ground: number, now: number) {
  for (let i = 0; i < 3; i++) {
    const age = (now / 320 + i / 3) % 1;
    ctx.globalAlpha = 0.45 * (1 - age);
    const size = 3 + age * 4;
    ctx.fillRect(DOG.x + 2 - age * 26, ground - size - age * 7, size, size);
  }
  ctx.globalAlpha = 1;
}

/** Draws rows of dots standing on `bottom`. */
function drawDots(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  colors: Record<string, string>,
  left: number,
  bottom: number,
  dot = DOT,
) {
  // Ends every dot on a whole pixel of the screen, so no gaps show.
  const snap = (value: number) =>
    Math.round(value * devicePixelRatio) / devicePixelRatio;
  const edge = (value: number) => snap(value * dot);
  const x0 = snap(left);
  const y0 = snap(bottom - rows.length * dot);
  const before = ctx.fillStyle;
  rows.forEach((row, y) => {
    for (const { 0: dots, index } of row.matchAll(/([^.])\1*/g)) {
      ctx.fillStyle = colors[dots.charAt(0)] ?? before;
      ctx.fillRect(
        x0 + edge(index),
        y0 + edge(y),
        edge(index + dots.length) - edge(index),
        edge(y + 1) - edge(y),
      );
    }
  });
  ctx.fillStyle = before;
}

/** A small label over a big number, with the leading zeros faint. */
function drawScore(
  ctx: CanvasRenderingContext2D,
  label: string,
  points: number,
  x: number,
  align: "left" | "right",
  size: number,
  hidden: boolean,
) {
  const write = (text: string, bottom: number, dot: number, faint = 0) => {
    const rows = pixelText(text);
    const width = (rows[0]?.length ?? 0) * dot;
    const left = align === "left" ? x : x - width;
    const split = faint * 8;
    ctx.globalAlpha = 0.25;
    drawDots(
      ctx,
      rows.map((row) => row.slice(0, split)),
      {},
      left,
      bottom,
      dot,
    );
    ctx.globalAlpha = 1;
    const solid = rows.map((row) => row.slice(split));
    drawDots(ctx, solid, {}, left + split * dot, bottom, dot);
  };
  write(label, 28, 2);
  const digits = String(points);
  const zeros = Math.max(5 - digits.length, 0);
  if (!hidden) write("0".repeat(zeros) + digits, 56, size, zeros);
}

function drawLucas(
  ctx: CanvasRenderingContext2D,
  game: Game,
  bottom: number,
  now: number,
  still: boolean,
) {
  const running = game.phase === "running";
  const beat = Math.floor(now / (running ? 95 : 250)) % 2 === 1;
  const stride = game.height > 0 || beat ? "stretch" : "gather";
  let rows: string[];
  if (isLow(game)) rows = [...LOW_BODY, ...LOW_LEGS[stride]];
  else rows = [...BODY, ...LEGS[running ? stride : "stand"]];
  if (beat && !still && !running)
    WAG.forEach((tail, i) => {
      const y = i + 4;
      rows[y] = tail + (rows[y] ?? "").slice(tail.length);
    });
  drawDots(ctx, rows, COAT, DOG.x, bottom + 2);
}

function readBest() {
  try {
    return Number(localStorage.getItem("lucas-best")) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value: number) {
  try {
    localStorage.setItem("lucas-best", String(value));
  } catch {
    // Storage is blocked: the record lasts until the next page.
  }
}
