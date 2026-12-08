// Test helpers: a small static server and Chromium. Playwright is not a dependency: like Peak's
// tests, these use the copy installed in the environment (cloud sessions preinstall it; locally
// run `npm i -g playwright && npx playwright install chromium` with NODE_PATH pointing at global
// modules).
//
// Peak's CSS comes from PEAK_DIST (a Peak checkout's dist/, after `npm run build` there) or from
// node_modules/@instacks/peak/dist. It must be Peak 1.8 or later: the slider's styles are Peak's.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const peakDist = path.resolve(process.env.PEAK_DIST ?? path.join(root, "node_modules/@instacks/peak/dist"));

export function checkPeak() {
  const css = path.join(peakDist, "peak.css");
  if (!existsSync(css) || !readFileSync(css, "utf8").includes(".peak-slider-track")) {
    throw new Error(
      `Peak 1.8+ not found at ${peakDist}. Install @instacks/peak@^1.8.0, or build a Peak checkout ` +
        "and set PEAK_DIST to its dist/ folder.",
    );
  }
}

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".map": "application/json" };

/**
 * Serves the repository at /, Peak's dist at /peak/. Fixtures fill in {{PEAK_CSS}} and
 * {{ROOT_CLASS}} from ?build=scoped (peak.scoped.css, and class="peak" on <html>).
 */
export async function serve() {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = url.pathname.startsWith("/peak/")
      ? path.join(peakDist, url.pathname.slice(6))
      : path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root) && !file.startsWith(peakDist)) return res.writeHead(403).end();
    if (!existsSync(file)) return res.writeHead(404).end();
    let body = readFileSync(file);
    if (url.pathname.startsWith("/test/fixtures/")) {
      const scoped = url.searchParams.get("build") === "scoped";
      body = body
        .toString()
        .replaceAll("{{PEAK_CSS}}", scoped ? "peak.scoped.css" : "peak.css")
        .replaceAll("{{ROOT_CLASS}}", scoped ? "peak" : "");
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, url: (p) => `http://127.0.0.1:${server.address().port}${p}` };
}

export async function launch() {
  let playwright;
  try {
    playwright = require("playwright");
  } catch {
    throw new Error(
      "Playwright not found. Install it globally (npm i -g playwright && npx playwright install chromium) " +
        "and make sure NODE_PATH includes your global node_modules.",
    );
  }
  return playwright.chromium.launch();
}
