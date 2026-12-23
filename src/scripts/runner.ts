import { HEAD, LEGS, TAIL_OUT } from "../lib/dog";
import {
  createGame,
  DOG,
  type Game,
  jump,
  LETTER,
  score,
  step,
} from "../lib/runner";

const PIXEL = 3;
/** A press this soon after losing was meant as a jump. */
const RESTART_DELAY = 500;

const button = document.querySelector<HTMLButtonElement>("#runner");
const canvas = button?.querySelector("canvas");
const label = button?.querySelector<HTMLElement>(".label");
const status = document.querySelector<HTMLElement>("#score");
const ctx = canvas?.getContext("2d");

if (button && canvas && ctx && label && status) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let game: Game = createGame(canvas.clientWidth);
  let last = 0;
  let endedAt = 0;
  let best = readBest();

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

    const ground = height - 8;
    ctx.fillRect(0, ground, width, 3);
    // Pebbles make the speed visible.
    for (let x = 90 - (game.distance % 170); x < width; x += 170)
      ctx.fillRect(x, ground + 5, 12, 2);

    ctx.font = `800 ${LETTER.height * 1.32}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    for (const { x, text } of game.obstacles)
      [...text].forEach((char, i) => {
        ctx.fillText(char, x + (i + 0.5) * LETTER.width, ground, LETTER.width);
      });

    drawDog(ctx, game, ground - game.height, now, reducedMotion.matches);

    const points = score(game);
    ctx.font = "600 16px ui-monospace, Menlo, Consolas, monospace";
    if (game.phase !== "ready") {
      ctx.textAlign = "right";
      ctx.fillText(String(points).padStart(5, "0"), width - 4, 18);
    }
    if (game.phase === "running" && points >= 100 && points % 100 < 12) {
      ctx.textAlign = "left";
      ctx.fillText(
        "woof!",
        DOG.x + DOG.width + 4,
        ground - game.height - DOG.height,
      );
    }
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
      saveBest(best);
    }
    show(
      "Play again: press Space or tap",
      `Score ${points}. ${record ? "New record, good dog!" : `Best ${best}.`}`,
    );
  };

  const show = (text: string, result: string) => {
    button.dataset.phase = game.phase;
    label.textContent = text;
    status.textContent = result;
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

  // The dog wags its tail while it waits.
  if (!reducedMotion.matches)
    setInterval(() => {
      if (game.phase === "ready" && !document.hidden) draw(performance.now());
    }, 250);
}

function drawDog(
  ctx: CanvasRenderingContext2D,
  game: Game,
  bottom: number,
  now: number,
  still: boolean,
) {
  const beat = Math.floor(now / (game.phase === "running" ? 90 : 250)) % 2;
  const legs =
    game.phase !== "running"
      ? LEGS.stand
      : game.height > 0 || beat
        ? LEGS.back
        : LEGS.front;
  const wag = (beat === 1 && !still) || game.phase === "over";
  const top = bottom - DOG.height + PIXEL;
  [...HEAD, ...legs].forEach((row, y) => {
    const tail = wag ? TAIL_OUT[y - 2] : undefined;
    const line = tail ? tail + row.slice(tail.length) : row;
    [...line].forEach((cell, x) => {
      if (cell === "#")
        ctx.fillRect(DOG.x + x * PIXEL, top + y * PIXEL, PIXEL, PIXEL);
    });
  });
}

function readBest() {
  try {
    return Number(localStorage.getItem("dog-best")) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value: number) {
  try {
    localStorage.setItem("dog-best", String(value));
  } catch {
    // Storage is blocked: the record lasts until the next page.
  }
}
