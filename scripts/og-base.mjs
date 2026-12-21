// npm run og-base: captures the link-preview base (design 5.4).
//
// With `npm run dev` running, this screenshots the DEV route ?og=template (src/dev/OgTemplate.tsx,
// which has the wordmark, tagline and city in the real fonts) into content/brand/og-base.png, and
// records what it showed in content/brand/og-base.json, so the build can warn when the name,
// tagline or city changes later. The build then composites each route's photo into the window.
//
//   npm run dev            (in another terminal)
//   npm run og-base
//
// Environment: DEV_ORIGIN (default http://localhost:5173) and CHROME_PATH (default: Google Chrome
// in ~/Applications). Chrome runs twice, through execFile (no shell): once to check that the
// template loaded its fonts, once to take the screenshot. The screenshot is checked too (review
// finding 28): if the wordmark band is flat, nothing is written.

import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BRAND = path.join(ROOT, "content", "brand");
const OUT_PNG = path.join(BRAND, "og-base.png");
const OUT_JSON = path.join(BRAND, "og-base.json");
const WIDTH = 1200;
const HEIGHT = 630;
/** Where the wordmark sits: across the centre square, from just above its cap top to below its baseline. */
const WORDMARK_BAND = { left: 285, top: 30, width: 630, height: 80 };
/** A real wordmark puts gold letters on noir; a blank or fallback-free capture is nearly one colour. */
const MIN_BAND_STDEV = 8;
const CHROME_TIMEOUT_MS = 60_000;
const DEFAULT_CHROME = path.join(os.homedir(), "Applications", "Google Chrome.app", "Contents", "MacOS", "Google Chrome");

const START_DEV = "Start npm run dev first (or set DEV_ORIGIN), then run npm run og-base.";
const FONTS = "The OG template didn't load its fonts, so the capture would show a fallback face. Check src/styles/fonts.css and try again.";

class Failure extends Error {}
const fail = (message) => {
  throw new Failure(message);
};
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (e) {
    return fail(`${rel(file)} can't be read (${e instanceof Error ? e.message : String(e)}).`);
  }
}

/** The dev origin, as an http(s) origin with nothing after it. */
function devOrigin() {
  const raw = process.env.DEV_ORIGIN ?? "http://localhost:5173";
  let url;
  try {
    url = new URL(raw);
  } catch {
    return fail(`DEV_ORIGIN ("${raw}") isn't a URL. Use something like http://localhost:5173.`);
  }
  if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    return fail(`DEV_ORIGIN ("${raw}") must be an http or https origin with no path, like http://localhost:5173.`);
  }
  return url.origin;
}

/** What the template shows, read the way the catalog reads it (review finding 6: the wordmark is shortName ?? name). */
async function brandRecord() {
  const config = await readJson(path.join(ROOT, "configs", "site.json"));
  const site = await readJson(path.join(ROOT, "content", "site.json"));
  const base = config?.base;
  if (typeof base !== "string" || !/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(base)) fail('configs/site.json needs a "base" like "/jewellery/".');
  const brand = site?.brand ?? {};
  const brandName = typeof brand.shortName === "string" ? brand.shortName : brand.name;
  const tagline = brand.tagline;
  const city = site?.service?.city;
  if (typeof brandName !== "string" || typeof tagline !== "string" || typeof city !== "string") {
    fail('content/site.json needs "brand.name", "brand.tagline" and "service.city" before the base can be captured.');
  }
  return { base, record: { brandName, tagline, city } };
}

async function checkDevServer(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), redirect: "manual" });
    await res.body?.cancel();
    if (res.status !== 200) fail(START_DEV);
  } catch (e) {
    if (e instanceof Failure) throw e;
    fail(START_DEV);
  }
}

async function chromePath() {
  const chrome = process.env.CHROME_PATH ?? DEFAULT_CHROME;
  try {
    await fs.access(chrome, fs.constants.X_OK);
  } catch {
    fail(`Chrome not found at ${chrome}. Set CHROME_PATH.`);
  }
  return chrome;
}

/** Runs Chrome with an argument array (never a shell) and resolves with its stdout. */
function runChrome(chrome, args) {
  return new Promise((resolve, reject) => {
    execFile(chrome, args, { timeout: CHROME_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
      if (!error) return resolve(stdout);
      if (error.code === "ENOENT") return reject(new Failure(`Chrome not found at ${chrome}. Set CHROME_PATH.`));
      const lines = String(stderr).trim().split("\n").filter(Boolean);
      const last = lines[lines.length - 1] ?? (error.killed ? `no answer within ${CHROME_TIMEOUT_MS / 1000}s` : error.message);
      reject(new Failure(`Chrome exited with an error: ${last.trim()}`));
    });
  });
}

/** Today in the local time zone, as YYYY-MM-DD. */
function localDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function main() {
  const { base, record } = await brandRecord();
  const url = `${devOrigin()}${base}?og=template&panel=0`;
  await checkDevServer(url);
  const chrome = await chromePath();

  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "kanaka-og-base-"));
  try {
    // Both runs share these flags. Its own throwaway profile keeps Chrome away from the user's.
    const flags = [
      "--headless=new",
      "--hide-scrollbars",
      `--window-size=${WIDTH},${HEIGHT}`,
      "--force-device-scale-factor=1",
      "--virtual-time-budget=6000",
      `--user-data-dir=${path.join(temp, "profile")}`,
      "--no-first-run",
      "--no-default-browser-check",
    ];

    // 1. The template sets data-og-ready="1" only after its three faces have loaded.
    const dom = await runChrome(chrome, [...flags, "--dump-dom", url]);
    if (!dom.includes('data-og-ready="1"')) fail(FONTS);

    // 2. The screenshot, from a second run.
    const shot = path.join(temp, "og-base.png");
    await runChrome(chrome, [...flags, `--screenshot=${shot}`, url]);
    let meta;
    try {
      meta = await sharp(shot).metadata();
    } catch {
      return fail("Chrome didn't write a screenshot. Try again.");
    }
    if (meta.width !== WIDTH || meta.height !== HEIGHT) fail(`The capture is ${meta.width}×${meta.height}, not ${WIDTH}×${HEIGHT}.`);

    // 3. The second run checks nothing by itself: if its fonts failed, the template rendered
    //    nothing and the image is blank. The wordmark band must show the gold letters. stats()
    //    reads the whole input whatever the pipeline says, so the band is cut out first.
    const band = await sharp(shot).extract(WORDMARK_BAND).png().toBuffer();
    const { channels } = await sharp(band).stats();
    const spread = Math.max(...channels.slice(0, 3).map((c) => c.stdev));
    if (!(spread > MIN_BAND_STDEV)) fail(FONTS);

    await fs.mkdir(BRAND, { recursive: true });
    await fs.copyFile(shot, OUT_PNG);
    const json = { ...record, capturedOn: localDate() };
    await fs.writeFile(OUT_JSON, `${JSON.stringify(json, null, 2)}\n`);
    const { size } = await fs.stat(OUT_PNG);
    console.log(`Captured ${rel(OUT_PNG)} (${WIDTH}×${HEIGHT}, ${Math.round(size / 1024)} KB) for "${record.brandName}" and wrote ${rel(OUT_JSON)}.`);
    console.log("Run npm run build to remake the link previews.");
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}

try {
  await main();
} catch (e) {
  console.error(`✖ ${e instanceof Failure ? e.message : `Unexpected error: ${e instanceof Error ? e.message : String(e)}`}`);
  process.exit(1);
}
