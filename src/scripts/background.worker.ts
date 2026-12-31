/// <reference lib="webworker" />
import { LETTERS, letterGrid } from "../lib/letter-grid";

export type BackgroundMessage = {
  canvas?: OffscreenCanvas;
  /** CSS pixels. */
  width?: number;
  height?: number;
  /** Device pixels per CSS pixel. */
  ratio?: number;
  /** 0 for black letters, 1 for white. */
  shade?: 0 | 1;
  animate?: boolean;
};

const SPACING = 30;
const SIZE = 12;
/** Enough for a slow fade, at half the cost of 60 frames per second. */
const FRAME_MS = 30;

// The GPU derives everything from the letter's number, so nothing is uploaded
// per letter. Hashing its cell keeps each letter in place on every page.
const VERTEX = `#version 300 es
uniform vec2 viewport, start;
uniform float ratio, time, shade;
uniform int columns;
out vec2 uv;
out float alpha;

uint hash(uint n) {
  n = (n ^ (n >> 16)) * 0x45d9f3bu;
  n = (n ^ (n >> 16)) * 0x45d9f3bu;
  return n ^ (n >> 16);
}

void main() {
  ivec2 cell = ivec2(gl_InstanceID % columns, gl_InstanceID / columns);
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  uint random = hash(uint(cell.x) * 7919u + uint(cell.y) * 104729u + 1u);

  vec2 origin = start + vec2(cell) * ${SPACING}.0 - ${SIZE / 2}.0;
  vec2 pixel = floor(origin * ratio) + corner * ${SIZE}.0 * ratio;
  vec2 position = pixel / (viewport * ratio) * 2.0 - 1.0;
  gl_Position = vec4(position.x, -position.y, 0, 1);

  uv = vec2((float(random % ${LETTERS.length}u) + corner.x) / ${LETTERS.length}.0, corner.y);
  float phase = float((random >> 8) & 0xffffu) / 65535.0;
  // White on dark stands out more than black on light.
  float strongest = mix(0.2, 0.15, shade);
  alpha = strongest * mix(0.5, 1.0, abs(fract(time + phase) * 2.0 - 1.0));
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D atlas;
uniform float shade;
in vec2 uv;
in float alpha;
out vec4 color;

void main() {
  float ink = texture(atlas, uv).a * alpha;
  color = vec4(vec3(shade) * ink, ink);
}`;

type State = Required<Omit<BackgroundMessage, "canvas">>;

const state: State = {
  width: 0,
  height: 0,
  ratio: 1,
  shade: 1,
  animate: false,
};
let renderer: ReturnType<typeof createRenderer> = null;
let frame = 0;
let lastDraw = 0;

function createRenderer(canvas: OffscreenCanvas) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("time");
  const shade = uniform("shade");
  let atlasRatio = 0;
  let count = 0;

  return {
    resize({ width, height, ratio }: State) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);

      const grid = letterGrid(width, height, SPACING);
      count = grid.columns * grid.rows;
      gl.uniform2f(uniform("viewport"), width, height);
      gl.uniform2f(uniform("start"), grid.startX, grid.startY);
      gl.uniform1f(uniform("ratio"), ratio);
      gl.uniform1i(uniform("columns"), grid.columns);

      if (atlasRatio !== ratio) {
        atlasRatio = ratio;
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          drawAtlas(Math.ceil(SIZE * ratio)),
        );
      }
    },
    draw() {
      gl.uniform1f(time, (Date.now() % 1000) / 1000);
      gl.uniform1f(shade, state.shade);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (count > 0) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}

/** Every letter in a row of square cells. */
function drawAtlas(cell: number): OffscreenCanvas {
  const atlas = new OffscreenCanvas(cell * LETTERS.length, cell);
  const context = atlas.getContext("2d");
  if (context) {
    context.font = `${cell}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    [...LETTERS].forEach((letter, i) => {
      context.fillText(letter, (i + 0.5) * cell, cell / 2);
    });
  }
  return atlas;
}

function loop(now: number) {
  frame = requestAnimationFrame(loop);
  if (now - lastDraw < FRAME_MS) return;
  lastDraw = now;
  renderer?.draw();
}

function update(resized: boolean) {
  cancelAnimationFrame(frame);
  if (!renderer) return;
  if (resized) renderer.resize(state);
  renderer.draw();
  if (state.animate) frame = requestAnimationFrame(loop);
}

self.onmessage = ({ data }: MessageEvent<BackgroundMessage>) => {
  const { canvas, ...changes } = data;
  Object.assign(state, changes);

  if (canvas) {
    renderer = createRenderer(canvas);
    if (!renderer) {
      self.postMessage("unsupported");
      return;
    }
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault(); // Allows the context to be restored.
      cancelAnimationFrame(frame);
      renderer = null;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      renderer = createRenderer(canvas);
      update(true);
    });
  }
  update("width" in changes);
};
