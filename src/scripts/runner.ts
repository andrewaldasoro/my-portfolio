import { BODY, COAT, LEGS, WAG } from "../lib/lucas";
import {
  createGame,
  DOG,
  type Game,
  jump,
  LETTER,
  score,
  step,
} from "../lib/runner";

/** Size of one dot of the drawing. */
const DOT = DOG.width / 24;
/** A press this soon after losing was meant as a jump. */
const RESTART_DELAY = 500;

const button = document.querySelector<HTMLButtonElement>("#runner");
const canvas = button?.querySelector("canvas");
const label = button?.querySelector<HTMLElement>(".label");
const result = document.querySelector<HTMLElement>("#result");
const pointsText = document.querySelector<HTMLElement>("#points");
const bestText = document.querySelector<HTMLElement>("#best");
const ctx = canvas?.getContext("2d");

if (button && canvas && ctx && label && result && pointsText && bestText) {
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

    ctx.font = `800 ${LETTER.height * 1.32}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    for (const { x, text } of game.obstacles)
      [...text].forEach((char, i) => {
        ctx.fillText(char, x + (i + 0.5) * LETTER.width, ground, LETTER.width);
      });

    const onGround = game.height === 0;
    if (game.phase === "running" && onGround && !reducedMotion.matches)
      drawDust(ctx, ground, now);

    const points = score(game);
    // A little love every hundred points.
    if (game.phase === "running" && points >= 100 && points % 100 < 12) {
      ctx.font = "20px system-ui";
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
    show("Playing: Space or tap to jump", "");
    last = performance.now();
    requestAnimationFrame(frame);
  };

  button.addEventListener("pointerdown", (event) => {
    if (event.button === 0) press();
  });
  // Enter and screen readers click without a pointer.
  button.addEventListener("click", (event) => {
    if (event.detail === 0) press();
  });

  const isJump = (event: KeyboardEvent) =>
    event.code === "Space" ||
    (event.code === "ArrowUp" && game.phase === "running");
  const isBusy = (target: EventTarget | null) =>
    target instanceof Element &&
    target !== button &&
    target.closest("input, select, textarea, button, [popover]") !== null;

  document.addEventListener("keydown", (event) => {
    if (!isJump(event) || isBusy(event.target)) return;
    event.preventDefault();
    if (!event.repeat) press();
  });
  // Releasing Space would also click the button.
  button.addEventListener("keyup", (event) => {
    if (event.code === "Space") event.preventDefault();
  });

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

function drawLucas(
  ctx: CanvasRenderingContext2D,
  game: Game,
  bottom: number,
  now: number,
  still: boolean,
) {
  const running = game.phase === "running";
  const beat = Math.floor(now / (running ? 95 : 250)) % 2 === 1;
  let legs = LEGS.stand;
  if (running) legs = game.height > 0 || beat ? LEGS.stretch : LEGS.gather;
  const wag = beat && !still && !running;
  const rows = [...BODY, ...legs];
  const top = bottom - rows.length * DOT + 2;
  // Ends every dot on a whole pixel of the screen, so no gaps show.
  const snap = (value: number) =>
    Math.round(value * devicePixelRatio) / devicePixelRatio;
  const edge = (value: number) => snap(value * DOT);
  const color = ctx.fillStyle;
  rows.forEach((row, y) => {
    const tail = wag ? WAG[y - 4] : undefined;
    const line = tail ? tail + row.slice(tail.length) : row;
    [...line].forEach((cell, x) => {
      const coat = COAT[cell];
      if (!coat) return;
      ctx.fillStyle = coat;
      ctx.fillRect(
        DOG.x + edge(x),
        snap(top) + edge(y),
        edge(x + 1) - edge(x),
        edge(y + 1) - edge(y),
      );
    });
  });
  ctx.fillStyle = color;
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
