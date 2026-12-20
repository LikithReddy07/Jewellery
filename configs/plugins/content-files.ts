import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PHOTO_RE, VARIANT_WIDTHS, isVariantSrc, variantSrc } from "../../src/lib/codes.ts";
import { parseContentFile, type AssetMeta, type ContentFile, type PhotoStat } from "../../src/config/validate.ts";

// Reads content/ and the photo files for the validator (design 4.6). Everything that touches the
// disk lives here; validate.ts stays pure. Photo paths are only opened when they match PHOTO_RE,
// which allows no "..", so a content value can never point the build outside public/photos.

export interface ContentSnapshot {
  files: ContentFile[];
  assets: AssetMeta;
}

const OG_BASE_PNG = ["content", "brand", "og-base.png"];

function toPosix(p: string): string {
  return p.split(path.sep).join("/");
}

function reason(e: unknown): string {
  const code = (e as NodeJS.ErrnoException | null)?.code;
  if (code === "EACCES" || code === "EPERM") return "permission denied";
  if (code === "EISDIR") return "it is a folder, not a file";
  return code ?? (e instanceof Error ? e.message : String(e));
}

function isMissing(e: unknown): boolean {
  const code = (e as NodeJS.ErrnoException | null)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/** Every file under `dir` (recursively) that passes `keep`, sorted so the output order is stable. */
async function listFiles(dir: string, keep: (name: string) => boolean): Promise<string[]> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (e) {
    if (isMissing(e)) return [];
    throw e;
  }
  const out: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(full, keep)));
    else if (entry.isFile() && keep(entry.name)) out.push(full);
  }
  return out.sort();
}

/** Width, height and format from the image header, and the size on disk. null when there is no file. */
async function imageStat(file: string): Promise<PhotoStat> {
  let buffer: Buffer;
  try {
    // A buffer rather than a path, so libvips never serves a cached result for a file edited in dev.
    buffer = await fs.readFile(file);
  } catch (e) {
    if (isMissing(e)) return null;
    return { error: reason(e) };
  }
  try {
    const meta = await sharp(buffer).metadata();
    return { width: meta.width ?? 0, height: meta.height ?? 0, format: meta.format ?? "unknown", bytes: buffer.length };
  } catch (e) {
    return { error: e instanceof Error ? e.message.replace(/\s+/g, " ").trim() : String(e) };
  }
}

/** Every string at a `src` key that looks like a photo path. */
function collectPhotoSrcs(value: unknown, into: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectPhotoSrcs(item, into);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key === "src" && typeof child === "string" && PHOTO_RE.test(child)) into.add(child);
      else collectPhotoSrcs(child, into);
    }
  }
}

async function totalBytes(dir: string): Promise<number> {
  const files = await listFiles(dir, () => true);
  const sizes = await Promise.all(files.map(async (f) => (await fs.stat(f)).size));
  return sizes.reduce((sum, n) => sum + n, 0);
}

/**
 * Reads every JSON file under content/ and the image metadata for every photo they name.
 * `config` is configs/site.json, already parsed by vite.config.ts.
 */
export async function readContent(root: string, publicDir: string, config: unknown): Promise<ContentSnapshot> {
  const contentDir = path.join(root, "content");
  const jsonFiles = await listFiles(contentDir, (name) => name.endsWith(".json"));
  const files: ContentFile[] = [{ file: "configs/site.json", data: config }];
  for (const abs of jsonFiles) {
    const file = toPosix(path.relative(root, abs));
    try {
      files.push(parseContentFile(file, await fs.readFile(abs, "utf8")));
    } catch (e) {
      files.push({ file, problem: `Can't read ${file}: ${reason(e)}.` });
    }
  }

  const masters = new Set<string>();
  for (const f of files) if (f.file.startsWith("content/") && f.data !== undefined) collectPhotoSrcs(f.data, masters);
  const targets = new Set<string>();
  for (const src of masters) {
    targets.add(src);
    if (!isVariantSrc(src)) for (const width of VARIANT_WIDTHS) targets.add(variantSrc(src, width));
  }
  const photos = new Map<string, PhotoStat>();
  await Promise.all(
    [...targets].map(async (src) => {
      photos.set(src, await imageStat(path.join(publicDir, ...src.split("/"))));
    }),
  );

  const [ogBasePng, photosBytes] = await Promise.all([imageStat(path.join(root, ...OG_BASE_PNG)), totalBytes(path.join(publicDir, "photos"))]);
  return { files, assets: { photos, ogBasePng, photosBytes } };
}
