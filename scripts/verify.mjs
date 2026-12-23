// Runs the checks that open no windows and prints only what failed.
// With --browser, also runs the ones that need a real browser.
import { spawn } from "node:child_process";

function run(name, command) {
  const start = performance.now();
  return new Promise((resolve) => {
    const child = spawn(command, { shell: true });
    let output = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (data) => {
        output += data;
      });
    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      console.log(`${code === 0 ? "ok  " : "FAIL"} ${name} (${seconds}s)`);
      if (code !== 0) console.log(output);
      resolve(code === 0);
    });
  });
}

const quick = await Promise.all([
  run("lint", "biome check"),
  run("types", "astro check"),
  run("unit tests", "vitest run --dir src"),
]);
// Each step needs the one before it.
const passed =
  quick.every(Boolean) &&
  (await run("build", "astro build && node scripts/check-dist.mjs")) &&
  (await run("site tests", "vitest run --dir tests")) &&
  (!process.argv.includes("--browser") ||
    (await run("browser tests", "playwright test --reporter=line")));
process.exit(passed ? 0 : 1);
