import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { archPath, kalasamPath } from "../../src/components/motifs/paths.ts";

// Link-preview images (design 5.4; 1.10 OG image). Each route's photo is cropped to the window that
// content/brand/og-base.png leaves empty, masked to the arch, and composited with a gold
// double-line frame and a kalasam finial. sharp renders no text: the wordmark
// (brand.shortName ?? brand.name), the tagline and the city are part of the base image, which
// npm run og-base captures from the OG template with the real fonts.

/** The photo window in base pixels (it matches the empty window in og-base.png). */
const WINDOW = { left: 428, top: 140, width: 344, height: 430 };
/** The frame box: the window plus a 20px margin on each side and 40px above for the outer line and finial. */
const FRAME = { left: 408, top: 100, width: 384, height: 490 };
/** The outer line runs this far outside the window edge, on both sides and over the top. */
const OUTER_GAP = 10;
const QUALITY = 82;
const RETRY_QUALITY = 72;
const LIMIT_KB = 300;
const CONCURRENCY = 4;

/** --gold-metal (design 1.2) as SVG stops. */
const GOLD_METAL_STOPS =
  '<stop offset="0" stop-color="#7A5A22"/><stop offset=".35" stop-color="#C9A14A"/><stop offset=".5" stop-color="#F3DE9A"/>' +
  '<stop offset=".72" stop-color="#B8893B"/><stop offset="1" stop-color="#7A5A22"/>';

/** The arch filled white: composited with `dest-in`, it keeps only the photo inside the window. */
export function archMaskSvg(w: number, h: number): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${archPath(w, h)}" fill="#fff"/></svg>`,
  );
}

/**
 * The frame in its own 384×490 box: the window edge (1.5px), an outer line 10px outside it (1px at
 * 60%), and the finial standing on the outer line's apex (1.25px), all in a diagonal gold.
 */
export function archFrameSvg(): Buffer {
  const dx = WINDOW.left - FRAME.left; // 20
  const dy = WINDOW.top - FRAME.top; // 40
  const outerTop = dy - OUTER_GAP; // 30: the outer line's apex, where the finial stands
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${FRAME.width}" height="${FRAME.height}" viewBox="0 0 ${FRAME.width} ${FRAME.height}">` +
      `<defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">${GOLD_METAL_STOPS}</linearGradient></defs>` +
      `<g fill="none" stroke="url(#gold)" stroke-linecap="round" stroke-linejoin="round">` +
      `<path transform="translate(${dx} ${dy})" stroke-width="1.5" d="${archPath(WINDOW.width, WINDOW.height)}"/>` +
      `<path transform="translate(${dx - OUTER_GAP} ${outerTop})" stroke-width="1" stroke-opacity=".6" d="${archPath(WINDOW.width + 2 * OUTER_GAP, WINDOW.height + OUTER_GAP)}"/>` +
      `<path transform="translate(${FRAME.width / 2} 0)" stroke-width="1.25" d="${kalasamPath(outerTop)}"/>` +
      `</g></svg>`,
  );
}

export interface OgJob {
  /** The file name under dist/og/, for messages. */
  file: string;
  /** The absolute path of the source photo (a master under public/photos/). */
  source: string;
  /** The source as the content names it, for messages: "public/photos/…". */
  label: string;
  /** The absolute output path. */
  out: string;
}

const reason = (e: unknown): string => (e instanceof Error ? e.message.replace(/\s+/g, " ").trim() : String(e));
const kb = (bytes: number): number => Math.ceil(bytes / 1024);

async function compose(base: Buffer, job: OgJob): Promise<Buffer> {
  let buffer: Buffer;
  try {
    const photo = await sharp(job.source)
      .resize(WINDOW.width, WINDOW.height, { fit: "cover", position: "attention" })
      .composite([{ input: archMaskSvg(WINDOW.width, WINDOW.height), blend: "dest-in" }])
      .png()
      .toBuffer();
    const image = sharp(base).composite([
      { input: photo, left: WINDOW.left, top: WINDOW.top },
      { input: archFrameSvg(), left: FRAME.left, top: FRAME.top },
    ]);
    buffer = await image.clone().jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();
    if (buffer.length > LIMIT_KB * 1024) buffer = await image.clone().jpeg({ quality: RETRY_QUALITY, mozjpeg: true }).toBuffer();
  } catch (e) {
    throw new Error(`Couldn't make og/${job.file} from ${job.label}: ${reason(e)}`);
  }
  if (buffer.length > LIMIT_KB * 1024) throw new Error(`OG image og/${job.file} is ${kb(buffer.length)} KB; the limit is ${LIMIT_KB} KB.`);
  return buffer;
}

/** Writes every job, a few at a time. `base` is the og-base.png file, already read. Any failure throws. */
export async function writeOgImages(jobs: readonly OgJob[], base: Buffer): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const job = jobs[next];
      next += 1;
      const buffer = await compose(base, job);
      await fs.mkdir(path.dirname(job.out), { recursive: true });
      await fs.writeFile(job.out, buffer);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, jobs.length) }, worker));
}
