// npm run photos (design 9.2): turns photos-inbox/ into the 4:5 WebP sets the site serves.
//
//   npm run photos                     photos-inbox/<collection>/<name>.{jpg,jpeg,png,webp}
//                                      → public/photos/<collection>/<name>.webp, -800w, -480w, -240w
//   npm run photos -- --force          also redo sets that are already newer than their input
//   npm run photos -- --placeholders   draw placeholder art (design 9.4) for every photo named in
//                                      content/ that has no file yet; never overwrites a file
//   npm run photos -- --og-base        write the interim, text-free content/brand/og-base.png and
//                                      og-base.json (design 5.4); never replaces a real capture
//
// --placeholders and --og-base leave the inbox alone, and can be combined. Optional crop hints live
// in photos-inbox/crops.json: { "<collection>/<name>": { "position": "attention" | "entropy" |
// "centre" | "top" | "bottom" } or { "extract": { "left", "top", "width", "height" } } }.
// sharp drops EXIF (and with it any GPS position) because this script never calls withMetadata().
// Exit code 1 on any error.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INBOX = path.join(ROOT, "photos-inbox");
const PHOTOS = path.join(ROOT, "public", "photos");
const CONTENT = path.join(ROOT, "content");
const BRAND = path.join(CONTENT, "brand");

// The same patterns as src/lib/codes.ts, which is the source of truth. A plain Node script can't
// import TypeScript without a loader.
const PHOTO_RE = /^photos\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/;
const NAME_RE = /^[a-z0-9-]+$/;
const VARIANT_NAME_RE = /-(?:240|480|800)w$/;

/** The master and its variants: size, starting quality and the size cap (design 9.2). */
const SIZES = [
  { suffix: "", width: 1200, height: 1500, quality: 74, capKB: 220 },
  { suffix: "-800w", width: 800, height: 1000, quality: 72, capKB: 120 },
  { suffix: "-480w", width: 480, height: 600, quality: 70, capKB: 60 },
  { suffix: "-240w", width: 240, height: 300, quality: 68, capKB: 25 },
];
const MIN_QUALITY = 50;
const POSITIONS = { attention: sharp.strategy.attention, entropy: sharp.strategy.entropy, centre: "centre", top: "top", bottom: "bottom" };

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const errors = [];
const rows = [];

// --------------------------------------------------------------------------------------------
// Encoding

/** WebP at the size's quality, stepping down by 8 (to 50 at most) while the file is over its cap. */
async function encode(image, size, label) {
  let quality = size.quality;
  for (;;) {
    const buffer = await image.clone().webp({ quality, effort: 6 }).toBuffer();
    if (buffer.length <= size.capKB * 1024) return { buffer, quality };
    if (quality === MIN_QUALITY) throw new Error(`${label} is still ${kb(buffer.length)} at quality ${MIN_QUALITY}; the cap is ${size.capKB} KB.`);
    quality = Math.max(MIN_QUALITY, quality - 8);
  }
}

/** Writes all four sizes. `source` is a function that returns a fresh sharp pipeline for a size. */
async function writeSet(outBase, source) {
  await fs.mkdir(path.dirname(outBase), { recursive: true });
  for (const size of SIZES) {
    const file = `${outBase}${size.suffix}.webp`;
    const { buffer, quality } = await encode(source(size), size, rel(file));
    await fs.writeFile(file, buffer);
    rows.push([rel(file), kb(buffer.length), String(quality)]);
  }
}

function printTable() {
  if (rows.length === 0) return;
  const header = ["File", "Size", "Quality"];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells) => cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join("  ");
  console.log(line(header));
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const r of rows) console.log(line(r));
}

// --------------------------------------------------------------------------------------------
// The inbox

async function readCrops() {
  const file = path.join(INBOX, "crops.json");
  let text;
  let mtime = 0;
  try {
    text = await fs.readFile(file, "utf8");
    mtime = (await fs.stat(file)).mtimeMs;
  } catch (e) {
    if (e.code === "ENOENT") return { hints: new Map(), mtime };
    throw e;
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error(`photos-inbox/crops.json is not valid JSON: ${e.message}`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error("photos-inbox/crops.json must hold one JSON object.");
  const hints = new Map();
  const isPx = (v) => Number.isInteger(v) && v >= 0;
  for (const [key, hint] of Object.entries(data)) {
    const bad = (why) => new Error(`photos-inbox/crops.json › "${key}": ${why}`);
    const [collection, name, extra] = key.split("/");
    if (extra !== undefined || !NAME_RE.test(collection ?? "") || !NAME_RE.test(name ?? "")) throw bad('keys look like "temple-kemp/ruby-kemp-choker-1".');
    if (typeof hint !== "object" || hint === null || Array.isArray(hint)) throw bad('use { "position": … } or { "extract": { … } }.');
    const keys = Object.keys(hint);
    if (keys.length === 1 && keys[0] === "position" && Object.hasOwn(POSITIONS, hint.position)) {
      hints.set(key, { position: POSITIONS[hint.position] });
    } else if (keys.length === 1 && keys[0] === "extract") {
      const x = hint.extract;
      const fields = typeof x === "object" && x !== null ? Object.keys(x).sort().join(",") : "";
      if (fields !== "height,left,top,width" || !isPx(x.left) || !isPx(x.top) || !isPx(x.width) || !isPx(x.height) || x.width === 0 || x.height === 0) {
        throw bad('"extract" needs whole-pixel "left", "top", "width" and "height".');
      }
      hints.set(key, { extract: x });
    } else {
      throw bad('use { "position": "attention" | "entropy" | "centre" | "top" | "bottom" } or { "extract": { "left", "top", "width", "height" } }.');
    }
  }
  return { hints, mtime };
}

async function listInbox() {
  let collections;
  try {
    collections = await fs.readdir(INBOX, { withFileTypes: true });
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
  const inputs = [];
  for (const dir of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    if (dir.name.startsWith(".") || dir.name === "crops.json") continue;
    if (!dir.isDirectory()) {
      errors.push(`Move photos-inbox/${dir.name} into a collection folder, like photos-inbox/temple-kemp/${dir.name}.`);
      continue;
    }
    if (!NAME_RE.test(dir.name)) {
      errors.push(`Rename photos-inbox/${dir.name}: use lowercase letters, digits and hyphens only.`);
      continue;
    }
    const seen = new Map();
    const files = await fs.readdir(path.join(INBOX, dir.name), { withFileTypes: true });
    for (const f of files.sort((a, b) => a.name.localeCompare(b.name))) {
      if (f.name.startsWith(".")) continue;
      const where = `photos-inbox/${dir.name}/${f.name}`;
      if (!f.isFile()) {
        errors.push(`${where}: put photos straight into the collection folder, not a folder inside it.`);
        continue;
      }
      const ext = path.extname(f.name).toLowerCase();
      const name = f.name.slice(0, f.name.length - ext.length);
      if (ext === ".heic" || ext === ".heif") {
        errors.push(`${where} is HEIC, which isn't supported. Export it from Photos as JPEG.`);
        continue;
      }
      if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
        errors.push(`${where}: use a JPEG, PNG or WebP file.`);
        continue;
      }
      if (!NAME_RE.test(name)) {
        errors.push(`Rename ${where}: use lowercase letters, digits and hyphens only.`);
        continue;
      }
      if (VARIANT_NAME_RE.test(name)) {
        errors.push(`Rename ${where}: names can't end in -240w, -480w or -800w, which the resized copies use.`);
        continue;
      }
      if (seen.has(name)) {
        errors.push(`${where} and ${seen.get(name)} would both become ${dir.name}/${name}.webp. Keep one.`);
        continue;
      }
      seen.set(name, where);
      inputs.push({ collection: dir.name, name, file: path.join(INBOX, dir.name, f.name), where });
    }
  }
  return inputs;
}

async function isFresh(outBase, since) {
  for (const size of SIZES) {
    try {
      if ((await fs.stat(`${outBase}${size.suffix}.webp`)).mtimeMs <= since) return false;
    } catch {
      return false;
    }
  }
  return true;
}

async function processInbox(force) {
  const inputs = await listInbox();
  if (inputs === null) {
    console.log("Nothing to do: there is no photos-inbox/ folder. Put photos in photos-inbox/<collection>/ and run this again.");
    return;
  }
  const { hints, mtime: cropsMtime } = await readCrops();
  let skipped = 0;
  for (const input of inputs) {
    const key = `${input.collection}/${input.name}`;
    const hint = hints.get(key);
    const outBase = path.join(PHOTOS, input.collection, input.name);
    try {
      const since = Math.max((await fs.stat(input.file)).mtimeMs, hint ? cropsMtime : 0);
      if (!force && (await isFresh(outBase, since))) {
        skipped += 1;
        continue;
      }
      const meta = await sharp(input.file).metadata();
      const width = meta.autoOrient?.width ?? meta.width;
      const height = meta.autoOrient?.height ?? meta.height;
      let region = { width, height };
      if (hint?.extract) {
        const x = hint.extract;
        if (x.left + x.width > width || x.top + x.height > height) {
          throw new Error(`the crops.json "extract" for ${key} goes outside the ${width}×${height} photo.`);
        }
        region = { width: x.width, height: x.height };
      }
      if (Math.min(region.width, region.height * 0.8) < 1200) {
        throw new Error(`${input.where} is too small (${region.width}×${region.height}). Its largest 4:5 crop must be at least 1200×1500 pixels.`);
      }
      const position = hint?.position ?? (hint?.extract ? "centre" : sharp.strategy.attention);
      await writeSet(outBase, (size) => {
        let image = sharp(input.file).autoOrient();
        if (hint?.extract) image = image.extract(hint.extract);
        return image.resize(size.width, size.height, { fit: "cover", position });
      });
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  if (inputs.length === 0) console.log("photos-inbox/ has no photos yet.");
  if (skipped > 0) console.log(`Skipped ${skipped} up-to-date ${skipped === 1 ? "photo" : "photos"} (use --force to redo them).`);
}

// --------------------------------------------------------------------------------------------
// Placeholder art (design 9.4): a noir showcase card with an arch, the piece's silhouette in gold,
// stone dots and three glints. Shapes only, no text.

const STONE_COLOURS = { ruby: "#B0213A", emerald: "#0E5E4A", pearl: "#EDE6D6", white: "#F4F4F0" };
const PEARL = STONE_COLOURS.pearl;
const MULTI = ["ruby", "emerald", "pearl", "white"];
const SILHOUETTES = {
  "full-set": "collar",
  necklace: "collar",
  "groom-necklace": "collar",
  "long-haara": "coins",
  "kasina-sara": "coins",
  "mango-necklace": "mangoes",
  earrings: "jhumki",
  "forehead-pendant": "pendant",
  "nose-ring": "pendant",
  "braid-ornament": "pendant",
  daabu: "band",
  vanki: "band",
  bangles: "band",
  anklets: "band",
};

/** For a photo no piece uses yet (a cover or the hero), guess the piece from its file name. */
function guessFromName(src) {
  const name = path.basename(src, ".webp");
  const has = (re) => re.test(name);
  let type = "necklace";
  if (has(/jhumki|earring|stud/)) type = "earrings";
  else if (has(/forehead|bottu|bille|nose|nattu/)) type = "forehead-pendant";
  else if (has(/daabu|odyana|vanki|bangle|kadaga|anklet|gejje/)) type = "bangles";
  else if (has(/mango|mavinakayi/)) type = "mango-necklace";
  else if (has(/kasu|coin|kasina|haara/)) type = "kasina-sara";
  const stones = ["ruby", "emerald", "pearl", "white", "multi"].filter((s) => has(new RegExp(s)));
  if (has(/enamel/)) stones.push("multi");
  if (has(/\bad\b|-ad-|starlight|cz/)) stones.push("white");
  if (stones.length === 0 && has(/kemp/)) stones.push("ruby", "emerald");
  return { type, stones: [...new Set(stones)] };
}

/** Stone colours in the order of `stones`; multi cycles through all four. null: plain gold. */
function stoneColours(stones) {
  const names = stones.flatMap((s) => (s === "multi" ? MULTI : [s])).filter((s) => STONE_COLOURS[s]);
  return names.length > 0 ? names.map((s) => STONE_COLOURS[s]) : null;
}

const f = (n) => Number(n.toFixed(1));
const curvePath = ([p0, p1, p2, p3]) => `M${p0} C${p1} ${p2} ${p3}`;

function bezierAt([p0, p1, p2, p3], t) {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** `count` points spread evenly by length along a cubic Bézier, from fraction `from` to `to`. Each has `s`, its fraction of the length. */
function along(curve, count, from = 0, to = 1) {
  const steps = 240;
  const samples = [bezierAt(curve, 0)];
  const lengths = [0];
  for (let i = 1; i <= steps; i += 1) {
    const p = bezierAt(curve, i / steps);
    lengths.push(lengths[i - 1] + Math.hypot(p.x - samples[i - 1].x, p.y - samples[i - 1].y));
    samples.push(p);
  }
  const total = lengths[steps];
  const points = [];
  for (let k = 0; k < count; k += 1) {
    const s = from + (count === 1 ? 0.5 : k / (count - 1)) * (to - from);
    const target = total * s;
    let i = 1;
    while (i < steps && lengths[i] < target) i += 1;
    const u = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    const a = samples[i - 1];
    const b = samples[i];
    points.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, angle: b.angle, s });
  }
  return points;
}

const bead = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#face)" stroke="#6E4F1C" stroke-width="1"/>`;
const pearl = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#pearl)" stroke="#9C8A6A" stroke-opacity=".7" stroke-width="1"/>`;

/** A stone in a gold bezel, with a highlight. Pearls are set bare. */
function stone(x, y, r, colour) {
  if (colour === PEARL) return pearl(x, y, r + 2);
  return [
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.5)}" fill="url(#face)" stroke="url(#metal)" stroke-width="1.5"/>`,
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${colour}"/>`,
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#facet)"/>`,
    `<circle cx="${f(x - r * 0.34)}" cy="${f(y - r * 0.36)}" r="${f(Math.max(1.4, r * 0.2))}" fill="#FFFFFF" fill-opacity=".6"/>`,
  ].join("");
}

/** A kasu coin: rim, inner ring and a centre boss (or a stone). */
function coin(x, y, r, colour) {
  return [
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#face)" stroke="url(#metal)" stroke-width="1.5"/>`,
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.74)}" fill="none" stroke="#6E4F1C" stroke-opacity=".55" stroke-width="1.2"/>`,
    colour ? stone(x, y, r * 0.26, colour) : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.24)}" fill="url(#face)" stroke="#6E4F1C" stroke-opacity=".5" stroke-width="1"/>`,
  ].join("");
}

function teardrop(x, top, length, width) {
  const tip = top + length;
  return `M${f(x)} ${f(top)} C${f(x + width)} ${f(top + length * 0.42)} ${f(x + width * 0.92)} ${f(tip)} ${f(x)} ${f(tip)} C${f(x - width * 0.92)} ${f(tip)} ${f(x - width)} ${f(top + length * 0.42)} ${f(x)} ${f(top)} Z`;
}

/** A drop hanging from (x, y): a stone set in a gold teardrop, or a pearl, under a small gold cap. */
function drop(x, y, length, colour) {
  const top = y + 9;
  const parts = [`<circle cx="${f(x)}" cy="${f(y + 4)}" r="5.5" fill="url(#face)" stroke="#6E4F1C" stroke-width="1"/>`];
  if (colour === PEARL) {
    parts.push(`<path d="${teardrop(x, top, length, length * 0.4)}" fill="url(#pearl)" stroke="#9C8A6A" stroke-opacity=".7" stroke-width="1"/>`);
  } else {
    parts.push(`<path d="${teardrop(x, top, length, length * 0.42)}" fill="url(#face)" stroke="url(#metal)" stroke-width="1.5"/>`);
    parts.push(`<path d="${teardrop(x, top + length * 0.2, length * 0.68, length * 0.27)}" fill="${colour}"/>`);
    parts.push(`<path d="${teardrop(x, top + length * 0.2, length * 0.68, length * 0.27)}" fill="url(#facet)"/>`);
  }
  parts.push(
    `<ellipse cx="${f(x - length * 0.12)}" cy="${f(top + length * 0.55)}" rx="${f(length * 0.05)}" ry="${f(length * 0.12)}" fill="#FFFFFF" fill-opacity=".45"/>`,
  );
  return parts.join("");
}

/** A mango (paisley) along a necklace, pointing along `angle`, with a stone in its belly. */
function mango(x, y, size, angle, colour) {
  const s = size;
  const d = `M0 ${f(-s)} C${f(s * 0.78)} ${f(-s * 0.62)} ${f(s * 0.72)} ${f(s * 0.58)} 0 ${f(s)} C${f(-s * 0.58)} ${f(s * 0.72)} ${f(-s * 0.82)} ${f(-s * 0.08)} ${f(-s * 0.26)} ${f(-s * 0.56)} C${f(-s * 0.1)} ${f(-s * 0.7)} ${f(-s * 0.08)} ${f(-s * 0.9)} 0 ${f(-s)} Z`;
  const centre = colour ? stone(0, s * 0.16, s * 0.22, colour) : `<circle cx="0" cy="${f(s * 0.16)}" r="${f(s * 0.2)}" fill="none" stroke="#6E4F1C" stroke-opacity=".6" stroke-width="1.2"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})"><path d="${d}" fill="url(#face)" stroke="url(#metal)" stroke-width="1.5"/>${centre}</g>`;
}

/** A lotus medallion: a ring of granulation, eight pointed petals and a centre stone. */
function medallion(x, y, r, colour) {
  const parts = [`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#disc)" stroke="url(#metal)" stroke-width="1.5"/>`];
  for (let i = 0; i < 16; i += 1) {
    const a = (i * 22.5 * Math.PI) / 180;
    parts.push(`<circle cx="${f(x + Math.cos(a) * (r + 9))}" cy="${f(y + Math.sin(a) * (r + 9))}" r="${f(Math.max(2.5, r * 0.045))}" fill="url(#face)"/>`);
  }
  const len = r * 0.5;
  for (let i = 0; i < 8; i += 1) {
    const petal = `M0 ${f(-r * 0.36)} C${f(len * 0.42)} ${f(-r * 0.5)} ${f(len * 0.34)} ${f(-r * 0.86)} 0 ${f(-r * 0.92)} C${f(-len * 0.34)} ${f(-r * 0.86)} ${f(-len * 0.42)} ${f(-r * 0.5)} 0 ${f(-r * 0.36)} Z`;
    parts.push(`<path d="${petal}" transform="translate(${f(x)} ${f(y)}) rotate(${i * 45 + 22.5})" fill="url(#face)" stroke="#6E4F1C" stroke-opacity=".7" stroke-width="1"/>`);
  }
  parts.push(colour ? stone(x, y, r * 0.3, colour) : coin(x, y, r * 0.36, null));
  return parts.join("");
}

function glint(x, y, r) {
  const k = r * 0.15;
  const star = `M${f(x)} ${f(y - r)} Q${f(x + k)} ${f(y - k)} ${f(x + r)} ${f(y)} Q${f(x + k)} ${f(y + k)} ${f(x)} ${f(y + r)} Q${f(x - k)} ${f(y + k)} ${f(x - r)} ${f(y)} Q${f(x - k)} ${f(y - k)} ${f(x)} ${f(y - r)} Z`;
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 1.1)}" fill="url(#glow)"/><path d="${star}" fill="#F3DE9A"/>`;
}

/** full-set, necklace: a kemp collar with stones along the band and 9 drops. groom-necklace: two strands of beads and pearls. */
function collar(colours, groom) {
  const outer = [[296, 560], [296, 1050], [904, 1050], [904, 560]];
  const inner = [[320, 560], [346, 958], [854, 958], [880, 560]];
  const mid = [[308, 560], [322, 1004], [878, 1004], [892, 560]];
  const parts = [
    `<path d="M296 560 C296 486 320 432 366 392 M904 560 C904 486 880 432 834 392" fill="none" stroke="url(#metal)" stroke-width="1.5"/>`,
  ];
  if (groom) {
    for (const p of along(inner, 33)) parts.push(pearl(p.x, p.y, 9));
    along(outer, 37).forEach((p, i) => parts.push(i % 2 === 0 ? bead(p.x, p.y, 11) : pearl(p.x, p.y, 10)));
    along(outer, 9, 0.2, 0.8).forEach((p, i) => parts.push(drop(p.x, p.y + 10, 40 + (1 - Math.abs(i - 4) / 4) * 34, PEARL)));
    return { svg: parts.join(""), glints: [[912, 486, 30], [292, 880, 20], [650, 1150, 24]], dy: 60 };
  }
  parts.push(
    `<path d="${curvePath(outer)} L880 560 C854 958 346 958 320 560 Z" fill="url(#band)" stroke="url(#metal)" stroke-width="1.5"/>`,
    `<path d="${curvePath(inner)}" fill="none" stroke="#6E4F1C" stroke-opacity=".5" stroke-width="1"/>`,
  );
  along(mid, 23, 0.02, 0.98).forEach((p, i) => {
    if (i % 2 === 0) parts.push(colours ? stone(p.x, p.y, 10, colours[(i / 2) % colours.length]) : coin(p.x, p.y, 13, null));
    else parts.push(bead(p.x, p.y, 5));
  });
  along(outer, 9, 0.2, 0.8).forEach((p, i) => {
    const centre = 1 - Math.abs(i - 4) / 4;
    parts.push(drop(p.x, p.y - 2, 46 + centre * 40, colours ? colours[i % colours.length] : PEARL));
  });
  return { svg: parts.join(""), glints: [[916, 488, 30], [290, 884, 20], [652, 1160, 24]], dy: 60 };
}

/** long-haara, kasina-sara: a long V of overlapping coins. mango-necklace: mangoes between beads. */
function strand(shape, colours) {
  const left = [[402, 392], [414, 820], [522, 1112], [600, 1172]];
  const right = [[798, 392], [786, 820], [678, 1112], [600, 1172]];
  const parts = [`<path d="${curvePath(left)} M${right[0]} C${right[1]} ${right[2]} ${right[3]}" fill="none" stroke="url(#metal)" stroke-width="1.5"/>`];
  for (const side of [left, right]) {
    if (shape === "mangoes") {
      along(side, 19, 0.03, 0.92).forEach((p, i) => {
        if (i % 2 === 0) parts.push(mango(p.x, p.y, 25 + p.s * 10, p.angle - 90, colours ? colours[(i / 2) % colours.length] : null));
        else parts.push(bead(p.x, p.y, 7));
      });
    } else {
      along(side, 17, 0.02, 0.92).forEach((p, i) => parts.push(coin(p.x, p.y, 15 + p.s * 13, colours && i % 4 === 3 ? colours[(i >> 2) % colours.length] : null)));
    }
  }
  const main = colours ? colours[0] : null;
  parts.push(shape === "mangoes" ? medallion(600, 1222, 58, main) : coin(600, 1222, 58, main));
  [-38, 0, 38].forEach((dx) => parts.push(drop(600 + dx, 1278 - (dx === 0 ? 0 : 10), dx === 0 ? 58 : 42, colours ? colours[colours.length - 1] : PEARL)));
  return { svg: parts.join(""), glints: [[838, 372, 28], [404, 950, 20], [700, 1290, 22]] };
}

function jhumki(x, y, colours) {
  const main = colours ? colours[0] : null;
  const parts = [medallion(x, y, 44, main)];
  for (let i = 1; i <= 3; i += 1) parts.push(bead(x, y + 52 + i * 13, 6));
  const top = y + 112;
  const rim = y + 334;
  const dome = `M${x - 124} ${rim} C${x - 124} ${top + 72} ${x - 66} ${top} ${x} ${top} C${x + 66} ${top} ${x + 124} ${top + 72} ${x + 124} ${rim} Z`;
  parts.push(`<path d="${dome}" fill="url(#dome)" stroke="url(#metal)" stroke-width="1.5"/>`);
  for (const k of [-0.62, -0.3, 0.3, 0.62]) {
    parts.push(`<path d="M${f(x + k * 40)} ${top + 8} C${f(x + k * 96)} ${top + 70} ${f(x + k * 120)} ${rim - 90} ${f(x + k * 122)} ${rim - 10}" fill="none" stroke="#5E4318" stroke-opacity=".45" stroke-width="1.2"/>`);
  }
  parts.push(`<path d="M${x - 104} ${top + 156} C${x - 50} ${top + 178} ${x + 50} ${top + 178} ${x + 104} ${top + 156}" fill="none" stroke="#F3DE9A" stroke-opacity=".5" stroke-width="1.2"/>`);
  for (let i = 0; i < 7; i += 1) {
    const t = (i - 3) / 3;
    const sx = x + t * 88;
    const sy = top + 188 - Math.abs(t) * 12 + t * t * 4;
    parts.push(colours ? stone(sx, sy, 8, colours[i % colours.length]) : bead(sx, sy, 6));
  }
  parts.push(`<ellipse cx="${x}" cy="${rim}" rx="126" ry="20" fill="url(#face)" stroke="url(#metal)" stroke-width="1.5"/>`);
  for (let i = 0; i < 13; i += 1) {
    const t = i / 12;
    const bx = x - 118 + t * 236;
    const by = rim + 12 + Math.sin(t * Math.PI) * 9;
    for (let k = 0; k < (i % 2 === 0 ? 3 : 2); k += 1) parts.push(pearl(bx, by + k * 17, 6.5));
  }
  return parts.join("");
}

function earrings(colours) {
  return { svg: jhumki(432, 548, colours) + jhumki(768, 618, colours), glints: [[900, 520, 28], [276, 812, 20], [604, 1140, 22]] };
}

/** forehead-pendant, nose-ring, braid-ornament: a chain of beads and stones down to a medallion with drops. */
function pendant(colours) {
  const parts = [`<path d="M600 386 C578 386 570 408 584 424" fill="none" stroke="url(#metal)" stroke-width="1.5" stroke-linecap="round"/>`];
  for (let i = 0; i < 20; i += 1) {
    const y = 438 + i * 23;
    if (colours && i % 5 === 4) parts.push(stone(600, y, 6.5, colours[Math.floor(i / 5) % colours.length]));
    else parts.push(bead(600, y, 6.5));
  }
  parts.push(medallion(600, 1004, 108, colours ? colours[0] : null));
  for (let i = 0; i < 5; i += 1) {
    const t = (i - 2) / 2;
    parts.push(drop(600 + t * 74, 1112 - Math.abs(t) * 22, 56 - Math.abs(t) * 12, colours ? colours[(i + 1) % colours.length] : PEARL));
  }
  return { svg: parts.join(""), glints: [[744, 860, 30], [470, 560, 18], [652, 1236, 22]] };
}

/** daabu, vanki, bangles, anklets: a band seen from just above, with a centre medallion. */
function band(colours) {
  const cy = 820;
  const parts = [
    `<path d="M240 ${cy} A360 150 0 0 1 960 ${cy} M270 ${cy} A330 126 0 0 1 930 ${cy}" fill="none" stroke="url(#metal)" stroke-width="1.5" stroke-opacity=".5"/>`,
    `<path d="M240 ${cy} A360 150 0 0 0 960 ${cy} L930 ${cy} A330 126 0 0 1 270 ${cy} Z" fill="url(#band)" stroke="url(#metal)" stroke-width="1.5"/>`,
  ];
  for (let i = 1; i < 18; i += 1) {
    const a = Math.PI * (i / 18);
    const x = 600 - Math.cos(a) * 345;
    const y = cy + Math.sin(a) * 138;
    if (Math.abs(i - 9) <= 1) continue;
    parts.push(colours && i % 2 === 0 ? stone(x, y, 8, colours[(i / 2) % colours.length]) : bead(x, y, i % 2 === 0 ? 8 : 5));
  }
  parts.push(medallion(600, 960, 90, colours ? colours[0] : null));
  [-38, 0, 38].forEach((dx) => parts.push(drop(600 + dx, 1056 - (dx === 0 ? 0 : 10), dx === 0 ? 54 : 40, colours ? colours[colours.length - 1] : PEARL)));
  return { svg: parts.join(""), glints: [[928, 716, 30], [298, 940, 20], [690, 1170, 22]], dy: -30 };
}

function placeholderSvg({ type, stones }) {
  const colours = stoneColours(stones);
  const shape = SILHOUETTES[type] ?? "collar";
  const art =
    shape === "collar"
      ? collar(colours, type === "groom-necklace")
      : shape === "coins" || shape === "mangoes"
        ? strand(shape, colours)
        : shape === "jhumki"
          ? earrings(colours)
          : shape === "pendant"
            ? pendant(colours)
            : band(colours);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
<defs>
  <radialGradient id="velvet" cx="600" cy="780" r="960" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#2A1A12"/><stop offset=".6" stop-color="#160F0B"/><stop offset="1" stop-color="#0D0A08"/>
  </radialGradient>
  <radialGradient id="lamp" cx="600" cy="800" r="480" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#C9A14A" stop-opacity=".13"/><stop offset="1" stop-color="#C9A14A" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="metal" x1="230" y1="330" x2="970" y2="1290" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#7A5A22"/><stop offset=".35" stop-color="#C9A14A"/><stop offset=".5" stop-color="#F3DE9A"/><stop offset=".72" stop-color="#B8893B"/><stop offset="1" stop-color="#7A5A22"/>
  </linearGradient>
  <linearGradient id="band" x1="240" y1="560" x2="960" y2="1060" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#5E4318"/><stop offset=".38" stop-color="#B8893B"/><stop offset=".5" stop-color="#E9CD84"/><stop offset=".64" stop-color="#9A7430"/><stop offset="1" stop-color="#4E3712"/>
  </linearGradient>
  <radialGradient id="face" cx=".36" cy=".3" r=".8">
    <stop offset="0" stop-color="#F3DE9A"/><stop offset=".45" stop-color="#C9A14A"/><stop offset="1" stop-color="#6E4F1C"/>
  </radialGradient>
  <radialGradient id="pearl" cx=".36" cy=".3" r=".85">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#EDE6D6"/><stop offset="1" stop-color="#A89A80"/>
  </radialGradient>
  <radialGradient id="facet" cx=".5" cy=".5" r=".5">
    <stop offset=".55" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".35"/>
  </radialGradient>
  <linearGradient id="dome" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#EBD08A"/><stop offset=".42" stop-color="#B8893B"/><stop offset="1" stop-color="#4E3712"/>
  </linearGradient>
  <radialGradient id="disc" cx=".4" cy=".35" r=".75">
    <stop offset="0" stop-color="#9A7430"/><stop offset="1" stop-color="#4E3712"/>
  </radialGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="#F3DE9A" stop-opacity=".32"/><stop offset="1" stop-color="#F3DE9A" stop-opacity="0"/></radialGradient>
  <filter id="lift" x="-10%" y="-10%" width="120%" height="125%">
    <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#000000" flood-opacity=".55"/>
  </filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.86  0 0 0 0.05 0"/>
  </filter>
</defs>
<rect width="1200" height="1500" fill="url(#velvet)"/>
<rect width="1200" height="1500" fill="url(#lamp)"/>
<rect width="1200" height="1500" filter="url(#grain)"/>
<path d="M96 1380 V624 A504 504 0 0 1 1104 624 V1380 Z" fill="none" stroke="url(#metal)" stroke-width="1.5"/>
<path d="M114 1362 V624 A486 486 0 0 1 1086 624 V1362 Z" fill="none" stroke="url(#metal)" stroke-width="1" stroke-opacity=".45"/>
<g fill="none" stroke="url(#metal)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M570 120 H630 M580 111 H620"/>
  <path d="M586 111 C578 99 584 84 600 84 C616 84 622 99 614 111"/>
  <path d="M591 84 C594 78 597 75 600 68 C603 75 606 78 609 84 M600 68 V57"/>
</g>
<g transform="translate(0 ${art.dy ?? 0})">
<g filter="url(#lift)">${art.svg}</g>
${art.glints.map(([x, y, r]) => glint(x, y, r)).join("")}
</g>
</svg>`;
}


async function readContentJson() {
  const out = [];
  async function walk(dir) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (e) {
      if (e.code === "ENOENT") return;
      throw e;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (full !== BRAND) await walk(full);
      } else if (entry.isFile() && entry.name.endsWith(".json")) {
        try {
          out.push({ file: full, data: JSON.parse(await fs.readFile(full, "utf8")) });
        } catch (e) {
          errors.push(`${rel(full)} can't be read (${e.message}). Fix it, then run this again.`);
        }
      }
    }
  }
  await walk(CONTENT);
  return out;
}

function collectSrcs(value, into) {
  if (Array.isArray(value)) for (const item of value) collectSrcs(item, into);
  else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "src" && typeof child === "string") into.add(child);
      else collectSrcs(child, into);
    }
  }
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function placeholders() {
  const files = await readContentJson();
  const srcs = new Set();
  const pieceHints = new Map();
  for (const { data } of files) {
    collectSrcs(data, srcs);
    const isPiece = typeof data?.code === "string" && Array.isArray(data?.photos);
    if (isPiece) {
      for (const p of data.photos) {
        if (typeof p?.src === "string" && !pieceHints.has(p.src)) {
          pieceHints.set(p.src, { type: data.type, stones: Array.isArray(data.stones) ? data.stones : [] });
        }
      }
    }
  }
  let drawn = 0;
  for (const src of [...srcs].sort()) {
    if (!PHOTO_RE.test(src) || /-(?:240|480|800)w\.webp$/.test(src)) continue; // the build reports these
    const master = path.join(ROOT, "public", ...src.split("/"));
    if (await exists(master)) continue;
    const hint = pieceHints.get(src) ?? guessFromName(src);
    try {
      const png = await sharp(Buffer.from(placeholderSvg(hint))).png().toBuffer();
      await writeSet(master.replace(/\.webp$/, ""), (size) => sharp(png).resize(size.width, size.height, { fit: "fill" }));
      drawn += 1;
    } catch (e) {
      errors.push(`Couldn't draw ${src}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(
    drawn > 0
      ? `Drew placeholder art for ${drawn} ${drawn === 1 ? "photo" : "photos"}. Add a row for each to CREDITS.md ("Original placeholder art, this repository").`
      : "Every photo named in content/ already has a file. Nothing to draw.",
  );
}

// --------------------------------------------------------------------------------------------
// The interim link-preview base (design 5.4): the noir ground, the empty window and the kolam row,
// with no text. `npm run og-base` replaces it with the real capture from the OG template.

function ogBaseSvg() {
  const dots = Array.from({ length: 9 }, (_, i) => 600 + (i - 4) * 18);
  let wave = `M${dots[0] - 9} 608`;
  for (let i = 0; i < dots.length; i += 1) wave += ` Q${dots[i]} ${i % 2 === 0 ? 599 : 617} ${dots[i] + 9} 608`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <radialGradient id="velvet" cx="600" cy="315" r="680" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#2A1A12"/><stop offset="1" stop-color="#0D0A08"/>
  </radialGradient>
  <linearGradient id="metal" x1="420" y1="590" x2="780" y2="626" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#7A5A22"/><stop offset=".35" stop-color="#C9A14A"/><stop offset=".5" stop-color="#F3DE9A"/><stop offset=".72" stop-color="#B8893B"/><stop offset="1" stop-color="#7A5A22"/>
  </linearGradient>
</defs>
<rect width="1200" height="630" fill="url(#velvet)"/>
<path d="M428 570 V312 A172 172 0 0 1 772 312 V570 Z" fill="#140F0B"/>
<path d="${wave}" fill="none" stroke="url(#metal)" stroke-width="1" stroke-opacity=".7"/>
${dots.map((x) => `<circle cx="${x}" cy="608" r="2.2" fill="#E9CD84"/>`).join("")}
</svg>`;
}

function localDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function ogBase() {
  const png = path.join(BRAND, "og-base.png");
  const record = path.join(BRAND, "og-base.json");
  if (await exists(png)) {
    let interim = false;
    try {
      interim = JSON.parse(await fs.readFile(record, "utf8")).interim === true;
    } catch {
      interim = false;
    }
    if (!interim) {
      errors.push("content/brand/og-base.png is a real capture. Delete it first if you really want the interim base.");
      return;
    }
  }
  let site;
  try {
    site = JSON.parse(await fs.readFile(path.join(CONTENT, "site.json"), "utf8"));
  } catch (e) {
    errors.push(`content/site.json can't be read (${e.message}), so the record can't name the brand.`);
    return;
  }
  const brand = site?.brand ?? {};
  const brandName = typeof brand.shortName === "string" ? brand.shortName : brand.name;
  const tagline = brand.tagline;
  const city = site?.service?.city;
  if (typeof brandName !== "string" || typeof tagline !== "string" || typeof city !== "string") {
    errors.push('content/site.json needs "brand.name", "brand.tagline" and "service.city" before the base can be recorded.');
    return;
  }
  await fs.mkdir(BRAND, { recursive: true });
  const buffer = await sharp(Buffer.from(ogBaseSvg())).png({ compressionLevel: 9 }).toBuffer();
  await fs.writeFile(png, buffer);
  // brandName is the wordmark the image shows: brand.shortName when it is set (review finding 6).
  const json = { brandName, tagline, city, capturedOn: localDate(), interim: true };
  await fs.writeFile(record, `${JSON.stringify(json, null, 2)}\n`);
  rows.push([rel(png), kb(buffer.length), "png"]);
  console.log(`Wrote the interim link-preview base for "${brandName}". Run npm run og-base once the OG template exists.`);
}

// --------------------------------------------------------------------------------------------

const FLAGS = new Set(["--force", "--placeholders", "--og-base"]);
const args = process.argv.slice(2);
const unknown = args.filter((a) => !FLAGS.has(a));
if (unknown.length > 0) {
  console.error(`Unknown option ${unknown.join(", ")}. Use --force, --placeholders or --og-base.`);
  process.exit(1);
}

try {
  if (args.includes("--placeholders")) await placeholders();
  if (args.includes("--og-base")) await ogBase();
  if (!args.includes("--placeholders") && !args.includes("--og-base")) await processInbox(args.includes("--force"));
} catch (e) {
  errors.push(e instanceof Error ? e.message : String(e));
}

printTable();
if (errors.length > 0) {
  console.error(`\n${errors.length === 1 ? "1 problem" : `${errors.length} problems`}:`);
  for (const e of errors) console.error(`  ✖ ${e}`);
  process.exit(1);
}
