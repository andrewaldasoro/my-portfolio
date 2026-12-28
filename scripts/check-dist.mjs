// Fails the build when a generated page is incomplete or too heavy.
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const dir = process.argv[2] ?? "dist";
const MAX_JS = 10_000; // bytes, compressed, per page
const MAX_FONTS = 16_000; // bytes, all together

const required = {
  title: /<title>[^<]+<\/title>/,
  description: /<meta name="description" content="[^"]+"/,
  canonical: /<link rel="canonical" href="https:\/\/andrewaldasoro\.com\//,
  "og:title": /<meta property="og:title" content="[^"]+"/,
  "og:image": /<meta property="og:image" content="https:\/\/[^"]+"/,
  h1: /<h1[^>]*>(?:\s|<(?!\/h1)[^>]*>)*[^\s<]/,
};

const pages = globSync(`${dir}/**/*.html`);
const problems = [];
let largest = 0;
if (!pages.includes(`${dir}/404.html`))
  problems.push(`${dir}/404.html is missing`);

// Amplify answers unknown addresses with plain text unless a function does it.
const answer = ".amplify/compute/default/404.html";
if (dir.startsWith(".amplify") && !existsSync(answer))
  problems.push(`${answer} is missing: Amplify would ignore our 404 page`);

// Shared files, such as the background worker, count toward every page.
const shared = globSync(`${dir}/_astro/*.js`).map((file) => readFileSync(file));

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  for (const [name, pattern] of Object.entries(required))
    if (!pattern.test(html)) problems.push(`${page} has no ${name}`);

  // Code shared by two scripts of a page moves to a file, which the offline
  // copy of the page would miss. Import it from one of them only.
  if (/<script[^>]* src=/.test(html))
    problems.push(`${page} loads a script file instead of inlining it`);

  // Astro drops the space at the end of a line of text: write {" "} there.
  const glued = html.match(/[\w.,]<a [^>]*>[^<]*|<\/a>\w+/);
  if (glued) problems.push(`${page} has words stuck together: ${glued[0]}`);

  const inline = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(
    (match) => Buffer.from(match[1]),
  );
  const size = gzipSync(Buffer.concat([...inline, ...shared])).length;
  if (size > MAX_JS)
    problems.push(`${page} has ${size} bytes of JavaScript, over ${MAX_JS}`);
  largest = Math.max(largest, size);
}

const fonts = globSync(`${dir}/_astro/fonts/*`).reduce(
  (total, file) => total + statSync(file).size,
  0,
);
if (fonts > MAX_FONTS)
  problems.push(`${fonts} bytes of fonts, over ${MAX_FONTS}`);

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(
  `${pages.length} pages, at most ${(largest / 1000).toFixed(1)} kB of JavaScript`,
);
