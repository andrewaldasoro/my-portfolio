import { BODY, COAT, LEGS, LOW_BODY, LOW_LEGS, WAG } from "../lib/lucas";
import { BIRD, BUSH, CAT, FLOCK, HYDRANT, INK } from "../lib/obstacles";
import {
  createGame,
  DOG,
  DOT,
  duck,
  type Game,
  isLow,
  jump,
  score,
  step,
} from "../lib/runner";

const GROUND = { hydrant: HYDRANT, bush: BUSH, cat: CAT };
/** A press this soon after losing was meant as a jump. */
const RESTART_DELAY = 500;

const button = document.querySelector<HTMLButtonElement>("#runner");
const canvas = button?.querySelector("canvas");
const label = button?.querySelector<HTMLElement>(".label");
const jumpButton = document.querySelector<HTMLButtonElement>("#jump");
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
  result &&
  pointsText &&
  bestText
) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let game: Game = createGame(canvas.clientWidth);
  let last = 0;
  let endedAt = 0;
  let best = readBest();
  bestText.textContent = String(best);

  const draw = (now: number) => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = devicePixelRatio;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(canvas).color;

    const ground = height - 14;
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
    // A little love every hundred points.
    if (game.phase === "running" && points >= 100 && points % 100 < 12) {
      ctx.font = "20px system-ui";
      ctx.textAlign = "center";
      ctx.globalAlpha = 1 - (points % 100) / 12;
      ctx.fillText(
        "♥",
        DOG.x + DOG.width,
        ground - game.height - DOG.height - (points % 100),
      );
      ctx.globalAlpha = 1;
    }
    drawLucas(ctx, game, ground - game.height, now, reducedMotion.matches);

    if (pointsText.textContent !== String(points))
      pointsText.textContent = String(points);
  };

  const frame = (now: number) => {
    step(game, (now - last) / 1000);
    last = now;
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
    }
    const starting = game.phase === "ready";
    jump(game);
    if (!starting) return;
    show("Jump over things, duck under birds", "");
    last = performance.now();
    requestAnimationFrame(frame);
  };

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

  // Lucas wags his tail while he waits.
  if (!reducedMotion.matches)
    setInterval(() => {
      if (game.phase === "ready" && !document.hidden) draw(performance.now());
    }, 250);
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
) {
  // Ends every dot on a whole pixel of the screen, so no gaps show.
  const snap = (value: number) =>
    Math.round(value * devicePixelRatio) / devicePixelRatio;
  const edge = (value: number) => snap(value * DOT);
  const x0 = snap(left);
  const y0 = snap(bottom - rows.length * DOT);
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
