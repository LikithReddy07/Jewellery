import type {
  Catalog,
  Collection,
  CollectionContent,
  IsoDate,
  Issue,
  Look,
  LookContent,
  Occasion,
  OccasionContent,
  Photo,
  PhotoRef,
  Piece,
  PieceContent,
  Site,
  SiteContent,
} from "./content.types.ts";
import { HEADLINE_MAX_EM, OG_CITY_MAX_EM, WORDMARK_FIT, advanceSum, displayWidth, wordmarkWidth } from "./display-metrics.ts";
import { COLLECTION_SPEC, CONFIG_SPEC, LOOK_SPEC, OCCASION_SPEC, PIECE_SPEC, SITE_SPEC, type Fields, type Spec } from "./schema.ts";
import { POLICY_IDS } from "./vocab.ts";
import { PHOTO_RE, VARIANT_WIDTHS, isCode, isSlug, isVariantSrc, masterSrc, pieceFileName, variantSrc } from "../lib/codes.ts";
import { fill, plural } from "../lib/copy.ts";
import { groupINR } from "../lib/money.ts";

// The content gate (design 4.3). validateContent() is pure: the build plugin reads the files and
// the image metadata, and this module decides. Errors fail `npm run build` and show the Vite
// overlay in dev; warnings are printed and listed in the DEV pill, and never fail the build.
//
// Two passes, as the design describes:
// 1. The spec pass walks schema.ts and gives every file the same wording for the general rules.
// 2. The rule pass checks what a field spec can't: cross-field limits, references between files,
//    identity and uniqueness, photo files on disk, and the derived warnings.
// A file is only cast to its type after its spec pass succeeded. References still resolve to a file
// whose own fields failed, as long as its slug or code is valid, so one typo doesn't cascade.

/** One JSON file, as read by the plugin. */
export interface ContentFile {
  /** Repository-relative path with forward slashes, for example "content/pieces/kn-h012.json". */
  file: string;
  /** The parsed JSON. */
  data?: unknown;
  /** Why the file couldn't be read or parsed, worded for the build output. */
  problem?: string;
}

/** What the plugin learned about one image. null: no such file. */
export type PhotoStat = { width: number; height: number; format: string; bytes: number } | { error: string } | null;

export interface AssetMeta {
  /** Every master named in content plus its variants, keyed by the path under public/ ("photos/…"). */
  photos: ReadonlyMap<string, PhotoStat>;
  /** content/brand/og-base.png */
  ogBasePng: PhotoStat;
  /** Total bytes under public/photos. */
  photosBytes: number;
}

export interface ValidationResult {
  issues: Issue[];
  /** null when any issue is an error. */
  catalog: Catalog | null;
}

// The values content/site.json ships with. They must never reach a real person (design 11.3).
export const WHATSAPP_PLACEHOLDER = "910000000000";
export const INSTAGRAM_PLACEHOLDER = "kanaka.placeholder";
export const STUDIO_ADDRESS_PLACEHOLDER = "Placeholder address, Jayanagar 4th Block, Bengaluru 560011";
export const STUDIO_MAPS_PLACEHOLDER = "https://maps.app.goo.gl/placeholder";

const MAPS_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "google.com", "www.google.com", "maps.google.com", "www.google.co.in", "maps.apple.com"]);
const OG_BASE_PNG = "content/brand/og-base.png";
const OG_BASE_JSON = "content/brand/og-base.json";
const PHOTO_BUDGET_WARN_BYTES = 6.5 * 1024 * 1024;
const MASTER_WARN_BYTES = 220 * 1024;
const RUNWAY_MAX = 8;
const DEFAULT_ORDER = 500;

/** The general messages (design 4.3), worded once so every file reads the same. */
const MSG = {
  type: '"{field}" must be {expected} (got {actual}).',
  length: '"{field}" must be {min}–{max} characters (now {n}).',
  listSize: '"{field}" needs {min}–{max} items (now {n}).',
  tupleSize: '"{field}" needs exactly {k} items (now {n}).',
  duplicate: '"{field}" lists "{v}" twice.',
  whitespace: 'Remove the spaces at the start or end of "{field}".',
  control: '"{field}" contains a hidden control character. Retype it.',
  format: '"{field}" is not in the expected format.',
  int: '"{field}" must be a whole number from {min} to {max}.',
  num: '"{field}" must be a number from {min} to {max}.',
  oneOf: '"{field}" must be one of: {list}.',
  date: '"{field}" must be a real date in YYYY-MM-DD.',
  missing: 'Missing "{field}".',
  unknown: 'Unknown field "{field}". Allowed fields: {list}.',
  photoSrc: '"{field}" must be a .webp path under public/photos, like "photos/temple-kemp/ruby-kemp-choker-1.webp".',
  photoVariant: '"{field}" points at a resized copy. Use the main file, "{master}".',
  alt: 'Add alt text (8–160 characters) that describes the piece, like "Kemp choker with ruby drops on black velvet".',
  credit: 'Keep "{field}" under 120 characters.',
} as const;

// ---------------------------------------------------------------------------------------------
// Reading

/** Parses one file's text. A syntax error becomes a problem with its line and column (design 5.8). */
export function parseContentFile(file: string, text: string): ContentFile {
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // a BOM from some Windows editors
  try {
    return { file, data: JSON.parse(body) as unknown };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const reported = /at position (\d+)/.exec(raw);
    const offset = jsonErrorOffset(body) ?? (reported ? Number(reported[1]) : body.length);
    const { line, column } = lineColumn(body, offset);
    const reason = raw
      .replace(/\s+in JSON at position \d+[\s\S]*$/, "")
      .replace(/,\s+(?:\.\.\.)?"[\s\S]*"(?:\.\.\.)?\s+is not valid JSON$/, "")
      .replace(/\.$/, "");
    return { file, problem: `Invalid JSON at line ${line}, column ${column}: ${reason}.` };
  }
}

/** Offset of the first syntax error, found by a small JSON scanner. V8 doesn't always report one. */
function jsonErrorOffset(text: string): number | null {
  let i = 0;
  const fail = (): never => {
    throw new RangeError(String(i));
  };
  const space = () => {
    while (i < text.length && (text[i] === " " || text[i] === "\t" || text[i] === "\n" || text[i] === "\r")) i += 1;
  };
  const string = () => {
    i += 1;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"') {
        i += 1;
        return;
      }
      if (ch < " ") fail();
      i += ch === "\\" ? 2 : 1;
    }
    fail();
  };
  const value = (): void => {
    space();
    const ch = text[i];
    if (ch === "{" || ch === "[") {
      const close = ch === "{" ? "}" : "]";
      i += 1;
      space();
      if (text[i] === close) {
        i += 1;
        return;
      }
      for (;;) {
        if (close === "}") {
          space();
          if (text[i] !== '"') fail();
          string();
          space();
          if (text[i] !== ":") fail();
          i += 1;
        }
        value();
        space();
        if (text[i] === ",") {
          i += 1;
          continue;
        }
        if (text[i] === close) {
          i += 1;
          return;
        }
        fail();
      }
    }
    if (ch === '"') return string();
    const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i, i + 64));
    if (number) {
      i += number[0].length;
      return;
    }
    for (const literal of ["true", "false", "null"]) {
      if (text.startsWith(literal, i)) {
        i += literal.length;
        return;
      }
    }
    fail();
  };
  try {
    value();
    space();
    if (i < text.length) fail();
    return null;
  } catch (e) {
    return e instanceof RangeError ? Math.min(Number(e.message), text.length) : null;
  }
}

function lineColumn(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, offset);
  const lines = before.split("\n");
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

/** One line per issue, as the build prints them: `✖ content/pieces/kn-h012.json › photos[0].alt: …`. */
export function formatIssues(issues: readonly Issue[]): string {
  return issues
    .map((i) => `${i.severity === "error" ? "✖" : "⚠"} ${i.file}${i.path ? ` › ${i.path}` : ""}: ${i.message}`)
    .join("\n");
}

// ---------------------------------------------------------------------------------------------
// Small helpers

type Obj = Record<string, unknown>;
type Info = { width: number; height: number; format: string; bytes: number };

function isObject(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function has(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isInfo(stat: PhotoStat | undefined): stat is Info {
  return stat !== null && stat !== undefined && !("error" in stat);
}

function chars(value: string): number {
  return [...value].length;
}

/** U+0000–001F, U+007F–009F, the line and paragraph separators and the bidi controls (design 4.3). */
function hasHiddenControl(value: string): boolean {
  for (const ch of value) {
    const c = ch.codePointAt(0) ?? 0;
    if (c <= 0x1f || (c >= 0x7f && c <= 0x9f) || c === 0x2028 || c === 0x2029) return true;
    if ((c >= 0x202a && c <= 0x202e) || (c >= 0x2066 && c <= 0x2069)) return true;
  }
  return false;
}

function describe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "a list";
  if (typeof value === "string") return "text";
  if (typeof value === "number") return Number.isInteger(value) ? "a whole number" : "a number";
  if (typeof value === "boolean") return value ? "true" : "false";
  return "an object";
}

function show(value: unknown): string {
  const text = JSON.stringify(value) ?? String(value);
  return text.length > 40 ? `${text.slice(0, 39)}…` : text;
}

function join(field: string, key: string): string {
  return field ? `${field}.${key}` : key;
}

export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function dayNumber(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

function isMapsUrl(value: string): boolean {
  const url = parseUrl(value);
  return url !== null && url.protocol === "https:" && MAPS_HOSTS.has(url.hostname);
}

function enumList(spec: Spec): string {
  if (spec.t === "enum") return spec.of.join(", ");
  if (spec.t === "list" && spec.item.t === "enum") return spec.item.of.join(", ");
  return "";
}

// ---------------------------------------------------------------------------------------------
// Issue collection

interface PhotoUse {
  file: string;
  path: string;
  src: string;
}

class Report {
  readonly issues: Issue[] = [];
  error(file: string, path: string, message: string): void {
    this.issues.push({ file, path, message, severity: "error" });
  }
  warn(file: string, path: string, message: string): void {
    this.issues.push({ file, path, message, severity: "warn" });
  }
  get hasErrors(): boolean {
    return this.issues.some((i) => i.severity === "error");
  }
}

interface WalkContext {
  file: string;
  report: Report;
  buildDate: IsoDate;
  photos: PhotoUse[];
}

// ---------------------------------------------------------------------------------------------
// The spec pass

type StrSpec = Extract<Spec, { t: "str" }>;

function fail(ctx: WalkContext, field: string, template: string, vars: Readonly<Record<string, string | number>> = {}): false {
  ctx.report.error(ctx.file, field, fill(template, { field, ...vars }));
  return false;
}

/** Type, hidden characters and edge whitespace: the checks every string gets. */
function checkText(value: unknown, field: string, ctx: WalkContext): value is string {
  if (typeof value !== "string") return fail(ctx, field, MSG.type, { expected: "text", actual: describe(value) });
  if (hasHiddenControl(value)) return fail(ctx, field, MSG.control);
  if (value !== value.trim()) return fail(ctx, field, MSG.whitespace);
  return true;
}

function walkStr(spec: StrSpec, value: unknown, field: string, ctx: WalkContext): boolean {
  if (!checkText(value, field, ctx)) return false;
  if (spec.re && !spec.re.test(value)) return fail(ctx, field, spec.reMsg ?? MSG.format);
  const n = chars(value);
  if (n < spec.min || n > spec.max) return fail(ctx, field, spec.msg ?? MSG.length, { min: spec.min, max: spec.max, n });
  return true;
}

function walkPhoto(value: unknown, field: string, ctx: WalkContext): boolean {
  if (!isObject(value)) return fail(ctx, field, MSG.type, { expected: "an object with src and alt", actual: describe(value) });
  let ok = true;
  const allowed = ["src", "alt", "credit"];
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) ok = fail(ctx, join(field, key), MSG.unknown, { list: allowed.join(", ") });
  }

  const srcField = join(field, "src");
  const src = value.src;
  if (src === undefined) ok = fail(ctx, srcField, MSG.missing);
  else if (!checkText(src, srcField, ctx)) ok = false;
  else if (!PHOTO_RE.test(src)) ok = fail(ctx, srcField, MSG.photoSrc);
  else if (isVariantSrc(src)) ok = fail(ctx, srcField, MSG.photoVariant, { master: masterSrc(src) });
  else ctx.photos.push({ file: ctx.file, path: srcField, src });

  const altField = join(field, "alt");
  const alt = value.alt;
  if (typeof alt !== "string" || alt.trim() === "") ok = fail(ctx, altField, MSG.alt);
  else if (!checkText(alt, altField, ctx)) ok = false;
  else if (chars(alt) < 8 || chars(alt) > 160) ok = fail(ctx, altField, MSG.alt);

  const creditField = join(field, "credit");
  const credit = value.credit;
  if (credit !== undefined) {
    if (!checkText(credit, creditField, ctx)) ok = false;
    else if (chars(credit) > 120) ok = fail(ctx, creditField, MSG.credit);
    else if (chars(credit) < 1) ok = fail(ctx, creditField, MSG.length, { min: 1, max: 120, n: 0 });
  }
  return ok;
}

function walkFields(fields: Fields, value: unknown, field: string, ctx: WalkContext): boolean {
  if (!isObject(value)) {
    if (!field) return fail(ctx, "", "This file must hold one JSON object {…} (got {actual}).", { actual: describe(value) });
    return fail(ctx, field, MSG.type, { expected: "an object", actual: describe(value) });
  }
  let ok = true;
  const allowed = Object.keys(fields).join(", ");
  for (const key of Object.keys(value)) {
    if (!has(fields, key)) ok = fail(ctx, join(field, key), MSG.unknown, { list: allowed });
  }
  for (const [key, spec] of Object.entries(fields)) {
    const path = join(field, key);
    const child = has(value, key) ? value[key] : undefined;
    if (child === undefined) {
      if (!spec.opt) ok = fail(ctx, path, MSG.missing);
    } else if (!walk(spec, child, path, ctx)) {
      ok = false;
    }
  }
  return ok;
}

function walk(spec: Spec, value: unknown, field: string, ctx: WalkContext): boolean {
  switch (spec.t) {
    case "str":
      return walkStr(spec, value, field, ctx);
    case "int": {
      if (typeof value === "number" && Number.isInteger(value) && value >= spec.min && value <= spec.max) return true;
      const vars = { min: spec.min, max: spec.max, v: show(value) };
      if (spec.msg) return fail(ctx, field, spec.msg, vars);
      if (typeof value !== "number") return fail(ctx, field, MSG.type, { expected: "a whole number", actual: describe(value) });
      return fail(ctx, field, MSG.int, vars);
    }
    case "num": {
      if (typeof value === "number" && Number.isFinite(value) && value >= spec.min && value <= spec.max) return true;
      const vars = { min: spec.min, max: spec.max, v: show(value) };
      if (spec.msg) return fail(ctx, field, spec.msg, vars);
      if (typeof value !== "number") return fail(ctx, field, MSG.type, { expected: "a number", actual: describe(value) });
      return fail(ctx, field, MSG.num, vars);
    }
    case "bool":
      if (typeof value === "boolean") return true;
      return fail(ctx, field, MSG.type, { expected: "true or false", actual: describe(value) });
    case "enum":
      if (typeof value === "string" && spec.of.includes(value)) return true;
      return fail(ctx, field, spec.msg ?? MSG.oneOf, { list: spec.of.join(", "), v: show(value) });
    case "date": {
      const good = typeof value === "string" && isRealDate(value) && !(spec.notFuture && value > ctx.buildDate);
      return good || fail(ctx, field, spec.msg ?? MSG.date, { v: show(value) });
    }
    case "list": {
      const vars = { min: spec.min, max: spec.max, list: enumList(spec) };
      if (!Array.isArray(value)) {
        return fail(ctx, field, spec.msg ?? MSG.type, { ...vars, expected: "a list [ … ]", actual: describe(value), n: 0 });
      }
      let ok = true;
      if (value.length < spec.min || value.length > spec.max) ok = fail(ctx, field, spec.msg ?? MSG.listSize, { ...vars, n: value.length });
      value.forEach((item, i) => {
        if (!walk(spec.item, item, `${field}[${i}]`, ctx)) ok = false;
      });
      if (spec.unique) {
        const seen = new Set<string>();
        const reported = new Set<string>();
        for (const item of value) {
          if (typeof item !== "string" && typeof item !== "number") continue;
          const key = `${typeof item}:${item}`;
          if (seen.has(key) && !reported.has(key)) {
            reported.add(key);
            ok = fail(ctx, field, spec.dupMsg ?? MSG.duplicate, { ...vars, v: String(item) });
          }
          seen.add(key);
        }
      }
      return ok;
    }
    case "tuple": {
      const k = spec.items.length;
      if (!Array.isArray(value)) return fail(ctx, field, spec.msg ?? MSG.type, { expected: "a list [ … ]", actual: describe(value), k, n: 0 });
      if (value.length !== k) return fail(ctx, field, spec.msg ?? MSG.tupleSize, { k, n: value.length });
      let ok = true;
      spec.items.forEach((item, i) => {
        if (!walk(item, value[i], `${field}[${i}]`, ctx)) ok = false;
      });
      return ok;
    }
    case "photo":
      return walkPhoto(value, field, ctx);
    case "obj":
      return walkFields(spec.fields, value, field, ctx);
  }
}

// ---------------------------------------------------------------------------------------------
// validateContent

type Kind = "collection" | "occasion" | "look" | "piece";
const KIND_DIRS: Record<string, Kind> = { collections: "collection", occasions: "occasion", looks: "look", pieces: "piece" };
const KIND_SPECS: Record<Kind, Fields> = { collection: COLLECTION_SPEC, occasion: OCCASION_SPEC, look: LOOK_SPEC, piece: PIECE_SPEC };

interface EntityFile {
  kind: Kind;
  file: string;
  /** The file name without .json. */
  name: string;
  data: unknown;
  /** The spec pass accepted every field. */
  ok: boolean;
}

/**
 * Validates every content file and, when there are no errors, builds the catalog.
 * `files` holds configs/site.json, content/site.json, every entity file and, when it exists,
 * content/brand/og-base.json. `buildDate` is today in Asia/Kolkata.
 */
export function validateContent(files: readonly ContentFile[], assets: AssetMeta, buildDate: IsoDate): ValidationResult {
  const report = new Report();
  const photos: PhotoUse[] = [];
  const specPass = (file: string, fields: Fields, data: unknown) => walkFields(fields, data, "", { file, report, buildDate, photos });

  let config: { base: string; siteUrl: string } | null = null;
  let site: SiteContent | null = null;
  let siteFile: ContentFile | undefined;
  let ogRecord: ContentFile | undefined;
  const entities: EntityFile[] = [];

  for (const f of files) {
    if (f.file === OG_BASE_JSON) {
      ogRecord = f;
      continue;
    }
    if (f.problem !== undefined) {
      report.error(f.file, "", f.problem);
      if (f.file === "content/site.json") siteFile = f;
      continue;
    }
    if (f.file === "configs/site.json") {
      if (specPass(f.file, CONFIG_SPEC, f.data)) config = f.data as { base: string; siteUrl: string };
      continue;
    }
    if (f.file === "content/site.json") {
      siteFile = f;
      if (specPass(f.file, SITE_SPEC, f.data)) site = f.data as SiteContent;
      continue;
    }
    const m = /^content\/(collections|occasions|looks|pieces)\/([^/]+)\.json$/.exec(f.file);
    if (!m) {
      report.error(
        f.file,
        "",
        "Unexpected file. Content goes in content/site.json, or one file per entry in content/collections/, content/occasions/, content/looks/ or content/pieces/.",
      );
      continue;
    }
    const kind = KIND_DIRS[m[1]];
    entities.push({ kind, file: f.file, name: m[2], data: f.data, ok: specPass(f.file, KIND_SPECS[kind], f.data) });
  }

  if (!siteFile) report.error("content/site.json", "", "Add content/site.json. It holds the brand, contact, booking and home page settings.");
  if (config) checkConfig(config, report);

  // Identity: file names, uniqueness, and the registries that references resolve against.
  const known: Record<Kind, Map<string, string>> = { collection: new Map(), occasion: new Map(), look: new Map(), piece: new Map() };
  const pieceSlugs = new Map<string, string>();
  for (const e of entities) {
    const data = isObject(e.data) ? e.data : {};
    if (e.kind === "piece") {
      const code = data.code;
      if (isCode(code)) {
        if (e.name !== pieceFileName(code)) report.error(e.file, "", `File name must be "${pieceFileName(code)}.json" to match its code.`);
        const other = known.piece.get(code);
        if (other) report.error(e.file, "code", `Code "${code}" is already used by ${other}.`);
        else known.piece.set(code, e.file);
      }
      const slug = data.slug;
      if (typeof slug === "string") {
        const other = pieceSlugs.get(slug);
        if (other) report.error(e.file, "slug", `Slug "${slug}" is already used by ${other}.`);
        else pieceSlugs.set(slug, e.file);
      }
    } else {
      const slug = data.slug;
      if (isSlug(slug)) {
        if (e.name !== slug) report.error(e.file, "", `File name must be "${slug}.json" to match its slug.`);
        const other = known[e.kind].get(slug);
        if (other) report.error(e.file, "slug", `Slug "${slug}" is already used by ${other}.`);
        else known[e.kind].set(slug, e.file);
      }
    }
  }

  for (const kind of ["collection", "occasion", "piece"] as const) {
    if (!entities.some((e) => e.kind === kind)) report.error(`content/${kind}s/`, "", `Add at least one ${kind}.`);
  }

  // The rule pass, on files whose spec pass succeeded.
  const valid = <T>(kind: Kind) => entities.filter((e) => e.kind === kind && e.ok).map((e) => ({ file: e.file, value: e.data as T }));
  const collections = valid<CollectionContent>("collection");
  const occasions = valid<OccasionContent>("occasion");
  const looks = valid<LookContent>("look");
  const pieces = valid<PieceContent>("piece");
  const rentByCode = new Map(pieces.map((p) => [p.value.code, p.value.rent]));
  const sorted = (kind: Kind) => [...known[kind].keys()].sort().join(", ");

  for (const { file, value: p } of pieces) {
    if (!known.collection.has(p.collection)) {
      report.error(file, "collection", `Unknown collection "${p.collection}". Use one of: ${sorted("collection")}.`);
    }
    (p.occasions ?? []).forEach((slug, i) => {
      if (!known.occasion.has(slug)) report.error(file, `occasions[${i}]`, `Unknown occasion "${slug}". Use one of: ${sorted("occasion")}.`);
    });
    if (p.extraDayRent > p.rent) {
      report.error(file, "extraDayRent", `"extraDayRent" must be a whole number from 1 to the rent (₹${groupINR(p.rent)}).`);
    }
    if (p.deposit < p.rent) {
      report.error(file, "deposit", `"deposit" (₹${groupINR(p.deposit)}) can't be less than the rent (₹${groupINR(p.rent)}).`);
    }
    if (p.type === "full-set" && (p.includes ?? []).length < 2) {
      report.error(file, "includes", "A full set must list what's included (2–12 items).");
    }
    (p.pairsWith ?? []).forEach((code, i) => {
      if (code === p.code) report.error(file, `pairsWith[${i}]`, `"pairsWith" can't include the piece itself.`);
      else if (!known.piece.has(code)) report.error(file, `pairsWith[${i}]`, `Unknown piece "${code}" in "pairsWith".`);
    });
  }

  for (const { file, value: o } of occasions) {
    if (o.pulls && !((o.pulls.types?.length ?? 0) > 0 || (o.pulls.styles?.length ?? 0) > 0 || (o.pulls.stones?.length ?? 0) > 0)) {
      report.error(file, "pulls", '"pulls" needs at least one of types, styles or stones, using known values.');
    }
  }

  for (const { file, value: l } of looks) {
    if (!known.occasion.has(l.occasion)) report.error(file, "occasion", `Unknown occasion "${l.occasion}". Use one of: ${sorted("occasion")}.`);
    l.pieces.forEach((code, i) => {
      if (!known.piece.has(code)) report.error(file, `pieces[${i}]`, `Unknown piece "${code}". Check content/pieces/.`);
    });
    const rents = l.pieces.map((code) => rentByCode.get(code));
    if (l.setRent !== undefined && rents.every((r) => r !== undefined)) {
      const total = rents.reduce<number>((sum, r) => sum + (r ?? 0), 0);
      if (l.setRent >= total) {
        report.error(file, "setRent", `"setRent" (₹${groupINR(l.setRent)}) must be less than the pieces' total rent (₹${groupINR(total)}), or leave it out.`);
      }
    }
  }

  // Warnings derived from the whole set of pieces wait until every piece file is valid, so one
  // broken piece doesn't also report its collection as empty or the home price as stale.
  const piecesComplete = entities.every((e) => e.kind !== "piece" || e.ok);
  const minRent = piecesComplete && pieces.length > 0 ? Math.min(...pieces.map((p) => p.value.rent)) : null;
  if (site) checkSite(site, report, buildDate, minRent, known.occasion, sorted("occasion"));

  // Derived warnings: featured counts and empty pages.
  const byOrder = <T extends { order?: number; name: string }>(a: { value: T }, b: { value: T }) =>
    (a.value.order ?? DEFAULT_ORDER) - (b.value.order ?? DEFAULT_ORDER) || a.value.name.localeCompare(b.value.name, "en");
  const featuredCollections = collections.filter((c) => c.value.featured === true).sort(byOrder);
  if (featuredCollections.length > RUNWAY_MAX) {
    const left = featuredCollections.slice(RUNWAY_MAX).map((c) => c.value.slug);
    report.warn(
      "content/collections/",
      "",
      `${featuredCollections.length} collections are featured, but the home runway shows ${RUNWAY_MAX}. These are left out: ${left.join(", ")}.`,
    );
  }
  for (const { file, value: c } of piecesComplete ? collections : []) {
    if (!pieces.some((p) => p.value.collection === c.slug)) report.warn(file, "", `Collection "${c.slug}" has no pieces yet, so its page will be empty.`);
  }
  const featuredOccasions = occasions.filter((o) => o.value.featured === true).sort(byOrder);
  if (featuredOccasions.length > 1) {
    report.warn(
      "content/occasions/",
      "",
      `${featuredOccasions.length} occasions are featured, but only the first, "${featuredOccasions[0].value.slug}", is used: the home picker opens on it.`,
    );
  }
  for (const { file, value: o } of piecesComplete ? occasions : []) {
    if (!pieces.some((p) => matchesOccasion(p.value, o))) report.warn(file, "", `Occasion "${o.slug}" matches no pieces.`);
  }

  // Photos on disk, then the files that sit beside the content.
  checkPhotos(photos, assets, report);
  checkOgBase(assets.ogBasePng, ogRecord, site, report);
  if (assets.photosBytes > PHOTO_BUDGET_WARN_BYTES) {
    report.warn("public/photos/", "", `Photos add up to ${(assets.photosBytes / 1048576).toFixed(1)} MB. The budget is about 6 MB.`);
  }
  const demo = entities.filter((e) => isObject(e.data) && e.data.demo === true).length;
  if (demo > 0) {
    report.warn(
      "content/",
      "",
      plural(demo, '1 demo entry is still in content/ (marked "demo": true).', '{n} demo entries are still in content/ (marked "demo": true).'),
    );
  }

  if (report.hasErrors || !config || !site) return { issues: report.issues, catalog: null };
  const catalog = normalize(
    config,
    site,
    collections.map((c) => c.value),
    occasions.map((o) => o.value),
    looks.map((l) => l.value),
    pieces.map((p) => p.value),
    assets,
  );
  return { issues: report.issues, catalog };
}

// ---------------------------------------------------------------------------------------------
// Rules for single files

function checkConfig(config: { base: string; siteUrl: string }, report: Report): void {
  const file = "configs/site.json";
  if (!/^\/(?:[A-Za-z0-9._~-]+\/)*$/.test(config.base)) {
    report.error(file, "base", 'configs/site.json: "base" must start and end with "/", like "/jewellery/" (or "/" on a custom domain).');
    return;
  }
  const url = parseUrl(config.siteUrl);
  if (!url || url.protocol !== "https:" || !config.siteUrl.endsWith("/") || url.search !== "" || url.hash !== "" || url.username !== "") {
    report.error(file, "siteUrl", 'configs/site.json: "siteUrl" must be an https URL ending in "/", like "https://likithreddy07.github.io/jewellery/".');
    return;
  }
  if (url.pathname !== config.base) report.error(file, "siteUrl", `configs/site.json: siteUrl's path (${url.pathname}) must equal base (${config.base}).`);
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function checkSite(
  site: SiteContent,
  report: Report,
  buildDate: IsoDate,
  minRent: number | null,
  occasionSlugs: ReadonlyMap<string, string>,
  occasionList: string,
): void {
  const file = "content/site.json";

  // The wordmark has to fit the phone header and the link-preview square (review finding 6).
  const wordmark = site.brand.shortName ?? site.brand.name;
  const field = site.brand.shortName !== undefined ? "brand.shortName" : "brand.name";
  const fix =
    site.brand.shortName !== undefined
      ? 'Set a shorter "brand.shortName".'
      : 'Add a shorter "brand.shortName" (1–16 characters) for the header and link previews.';
  const phone = wordmarkWidth(wordmark, WORDMARK_FIT.phone.tracking);
  const og = wordmarkWidth(wordmark, WORDMARK_FIT.og.tracking);
  if (phone > WORDMARK_FIT.phone.maxEm) {
    report.error(file, field, `"${field}" ("${wordmark}") is ${phone.toFixed(2)}em wide; the phone header fits ${WORDMARK_FIT.phone.maxEm}em. ${fix}`);
  } else if (og > WORDMARK_FIT.og.maxEm) {
    report.error(file, field, `"${field}" ("${wordmark}") is ${og.toFixed(2)}em wide in the link preview, which fits ${WORDMARK_FIT.og.maxEm}em. ${fix}`);
  }

  if (site.contact.whatsapp === WHATSAPP_PLACEHOLDER) {
    report.warn(
      file,
      "contact.whatsapp",
      `TODO(personalize): "contact.whatsapp" is the placeholder ${WHATSAPP_PLACEHOLDER}. Bookings won't reach anyone until you change it.`,
    );
  }
  if (site.contact.instagram === INSTAGRAM_PLACEHOLDER) {
    report.warn(file, "contact.instagram", 'TODO(personalize): "contact.instagram" is a placeholder, so the Instagram link is hidden.');
  }

  if (!site.service.delivery && !site.service.pickup) report.error(file, "service", 'Offer at least one of "service.delivery" or "service.pickup".');

  const studio = site.studio;
  if (studio.mapsUrl !== undefined && !isMapsUrl(studio.mapsUrl)) {
    report.error(file, "studio.mapsUrl", '"studio.mapsUrl" must be an https Google Maps or Apple Maps link.');
  }
  if (studio.enabled) {
    for (const key of ["name", "address", "hours"] as const) {
      if (studio[key] === undefined) report.error(file, `studio.${key}`, `Missing "studio.${key}". The Visit page needs it while "studio.enabled" is true.`);
    }
    // Review finding 22: enabling the studio with the shipped values would publish a fake address.
    if (studio.address === STUDIO_ADDRESS_PLACEHOLDER) {
      report.warn(file, "studio.address", 'TODO(personalize): "studio.address" is still the placeholder, and the studio is enabled, so the Visit page shows it.');
    }
    if (studio.mapsUrl === STUDIO_MAPS_PLACEHOLDER) {
      report.warn(file, "studio.mapsUrl", 'TODO(personalize): "studio.mapsUrl" is still the placeholder link, and the studio is enabled. Paste the real map link.');
    }
  }

  const days = site.booking.rentalDays;
  if (days < 3) {
    report.warn(
      file,
      "booking.rentalDays",
      `The default collect/return window is 3 days, so every booking will include ${plural(3 - days, "1 extra day", "{n} extra days")}.`,
    );
  }

  const meter = site.meter;
  const age = dayNumber(buildDate) - dayNumber(meter.goldRateDate);
  if (age > 30) report.warn(file, "meter.goldRateDate", `The gold rate is ${age} days old. Update "meter" so the comparison stays honest.`);
  const { minGrams: lo, maxGrams: hi, defaultGrams: start, stepGrams: step } = meter;
  if (!(lo < start && start < hi) || (hi - lo) % step !== 0 || (start - lo) % step !== 0) {
    report.error(file, "meter", '"meter" grams must satisfy min < default < max, with the step dividing both gaps.');
  }
  const tiers = meter.tiers;
  const rising = tiers.every((t, i) => i === 0 || (t.uptoGrams > tiers[i - 1].uptoGrams && t.rent > tiers[i - 1].rent));
  if (!rising || tiers[tiers.length - 1].uptoGrams < hi) {
    report.error(file, "meter.tiers", '"meter.tiers" must go up in grams and rent, and the last tier must reach maxGrams.');
  }

  const counts = new Map<string, number>();
  for (const p of site.policies) counts.set(p.id, (counts.get(p.id) ?? 0) + 1);
  const missing = POLICY_IDS.filter((id) => !counts.has(id));
  const repeated = POLICY_IDS.filter((id) => (counts.get(id) ?? 0) > 1);
  if (missing.length > 0 || repeated.length > 0) {
    const detail = [missing.length > 0 ? `missing: ${missing.join(", ")}` : "", repeated.length > 0 ? `repeated: ${repeated.join(", ")}` : ""]
      .filter(Boolean)
      .join("; ");
    report.error(file, "policies", `"policies" must include deposit, damage, late-return, cancellation, id-check and cleaning exactly once (${detail}).`);
  }

  // Review finding 22: only answers about the advance have to quote the advance percentage.
  site.faq.forEach((item, i) => {
    const answer = item.a.join("\n");
    if (!/advance/i.test(answer)) return;
    const wrong = new Set<number>();
    for (const match of answer.matchAll(/(\d{1,3})\s?%/g)) {
      const n = Number(match[1]);
      if (n !== site.booking.advancePercent) wrong.add(n);
    }
    for (const n of wrong) report.warn(file, `faq[${i}]`, `"faq[${i}]" says ${n}%, but "booking.advancePercent" is ${site.booking.advancePercent}.`);
  });

  site.reviews.forEach((review, i) => {
    if (!occasionSlugs.has(review.occasion)) {
      report.error(file, `reviews[${i}].occasion`, `"reviews[${i}].occasion" must be one of: ${occasionList}.`);
    }
  });

  site.home.headline.forEach((line, i) => {
    const width = displayWidth(line);
    if (width > HEADLINE_MAX_EM) {
      report.error(
        file,
        `home.headline[${i}]`,
        `"home.headline[${i}]" ("${line}") is ${width.toFixed(2)}em wide; the laptop hero fits ${HEADLINE_MAX_EM}em. Shorten it or move a word to another line.`,
      );
    }
  });

  if (minRent !== null) {
    const amounts = new Set<number>();
    for (const match of site.home.sub.matchAll(/₹\s?(\d[\d,]*)/g)) amounts.add(Number(match[1].replace(/,/g, "")));
    for (const n of amounts) {
      if (n !== minRent) report.warn(file, "home.sub", `"home.sub" says ₹${groupINR(n)}, but the cheapest piece now rents for ₹${groupINR(minRent)}.`);
    }
  }
  const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
  for (const match of site.home.sub.matchAll(/\b(\d+|one|two|three|four|five|six|seven) days?\b/gi)) {
    const token = match[1].toLowerCase();
    const n = words[token] ?? Number(token);
    if (n !== days) report.warn(file, "home.sub", `"home.sub" says "${match[0]}", but "booking.rentalDays" is ${days}.`);
  }

  if (site.todo.length > 0) {
    const first = site.todo.slice(0, 3).map((t) => t.replace(/^TODO\(personalize\):\s*/, ""));
    const more = site.todo.length > 3 ? "…" : "";
    report.warn(
      file,
      "todo",
      `${plural(site.todo.length, "TODO(personalize): 1 placeholder left", "TODO(personalize): {n} placeholders left")} in content/site.json: ${first.join("; ")}${more}`,
    );
  }
}

function matchesOccasion(piece: PieceContent, occasion: OccasionContent): boolean {
  if ((piece.occasions ?? []).includes(occasion.slug)) return true;
  return pullsMatch(piece, occasion.pulls);
}

/** Every pulls list that is present and non-empty must match (type ∈ types; styles and stones overlap). */
function pullsMatch(piece: PieceContent, pulls: OccasionContent["pulls"]): boolean {
  if (!pulls) return false;
  const lists: Array<[readonly string[] | undefined, readonly string[]]> = [
    [pulls.types, [piece.type]],
    [pulls.styles, piece.styles],
    [pulls.stones, piece.stones ?? []],
  ];
  const active = lists.filter(([wanted]) => wanted !== undefined && wanted.length > 0);
  return active.length > 0 && active.every(([wanted, own]) => own.some((v) => (wanted ?? []).includes(v)));
}

function checkPhotos(uses: readonly PhotoUse[], assets: AssetMeta, report: Report): void {
  const warned = new Set<string>();
  for (const use of uses) {
    const stat = assets.photos.get(use.src);
    const where = `public/${use.src}`;
    if (stat === null || stat === undefined) {
      report.error(use.file, use.path, `Photo not found: ${where}. Add the file or fix the path.`);
      continue;
    }
    if ("error" in stat) {
      report.error(use.file, use.path, `Can't read ${where}: ${stat.error}.`);
      continue;
    }
    if (stat.format !== "webp") {
      report.error(use.file, use.path, `${where} is ${stat.format.toUpperCase()}, not WebP. Run npm run photos to convert it.`);
      continue;
    }
    if (Math.abs(stat.width / stat.height - 0.8) > 0.008) {
      report.error(
        use.file,
        use.path,
        `${where} is ${stat.width}×${stat.height}. Photos must be 4:5 portrait, for example 1200×1500. Run npm run photos to crop it.`,
      );
      continue;
    }
    if (stat.width < 800 || stat.width > 1600) {
      report.error(use.file, use.path, `${where} is ${stat.width}px wide. Use 800–1600px; 1200 is ideal.`);
      continue;
    }
    if (warned.has(use.src)) continue;
    warned.add(use.src);
    for (const width of VARIANT_WIDTHS) {
      if (width >= stat.width) continue;
      const variant = variantSrc(use.src, width);
      if (!isExactVariant(assets.photos.get(variant), width)) {
        report.warn(use.file, use.path, `public/${variant} is missing or the wrong size, so phones download a bigger photo. Run npm run photos.`);
      }
    }
    if (stat.bytes > MASTER_WARN_BYTES) report.warn(use.file, use.path, `${where} is ${Math.round(stat.bytes / 1024)} KB. Aim for under 160 KB.`);
  }
}

function isExactVariant(stat: PhotoStat | undefined, width: number): boolean {
  return isInfo(stat) && stat.format === "webp" && stat.width === width && stat.height === (width * 5) / 4;
}

function checkOgBase(png: PhotoStat, record: ContentFile | undefined, site: SiteContent | null, report: Report): void {
  if (!isInfo(png) || png.format !== "png" || png.width !== 1200 || png.height !== 630) {
    report.error(OG_BASE_PNG, "", 'Missing or wrong-size content/brand/og-base.png. It must be a 1200×630 PNG; see "Link previews" in the README.');
  }
  const unreadable = (reason: string) =>
    report.warn(OG_BASE_JSON, "", `${OG_BASE_JSON} is missing or unreadable (${reason}), so link previews can't be checked against the brand. Run npm run og-base.`);
  if (!record) return unreadable("not found");
  if (record.problem !== undefined) return unreadable(record.problem.replace(/\.$/, ""));
  const data = record.data;
  if (!isObject(data)) return unreadable("not a JSON object");
  const allowed = ["brandName", "tagline", "city", "capturedOn", "interim"];
  const extra = Object.keys(data).find((k) => !allowed.includes(k));
  if (extra !== undefined) return unreadable(`unknown field "${extra}"`);
  for (const key of ["brandName", "tagline", "city"]) {
    if (typeof data[key] !== "string") return unreadable(`"${key}" must be text`);
  }
  if (typeof data.capturedOn !== "string" || !isRealDate(data.capturedOn)) return unreadable('"capturedOn" must be a date in YYYY-MM-DD');
  if (data.interim !== undefined && typeof data.interim !== "boolean") return unreadable('"interim" must be true or false');

  if (data.interim === true) report.warn(OG_BASE_PNG, "", `${OG_BASE_PNG} is the interim base without the wordmark. Run npm run og-base.`);
  if (!site) return;
  // The image shows the wordmark, so a short name is what it must match (review finding 6).
  const brandField = site.brand.shortName !== undefined ? "brand.shortName" : "brand.name";
  const pairs: Array<[unknown, string, string]> = [
    [data.brandName, site.brand.shortName ?? site.brand.name, brandField],
    [data.tagline, site.brand.tagline, "brand.tagline"],
    [data.city, site.service.city, "service.city"],
  ];
  for (const [old, now, field] of pairs) {
    if (old !== now) report.warn(OG_BASE_PNG, "", `${OG_BASE_PNG} was captured for "${String(old)}", but ${field} is now "${now}". Run npm run og-base.`);
  }
}

// ---------------------------------------------------------------------------------------------
// The normalized catalog (design 4.2)

function normalize(
  config: { base: string; siteUrl: string },
  content: SiteContent,
  collectionsIn: CollectionContent[],
  occasionsIn: OccasionContent[],
  looksIn: LookContent[],
  piecesIn: PieceContent[],
  assets: AssetMeta,
): Catalog {
  const { base, siteUrl } = config;

  const photo = (ref: PhotoRef): Photo => {
    const master = assets.photos.get(ref.src) as Info;
    const set: string[] = [];
    for (const width of [...VARIANT_WIDTHS].reverse()) {
      const variant = variantSrc(ref.src, width);
      if (width < master.width && isExactVariant(assets.photos.get(variant), width)) set.push(`${base}${variant} ${width}w`);
    }
    set.push(`${base}${ref.src} ${master.width}w`);
    return { src: `${base}${ref.src}`, srcSet: set.join(", "), width: master.width, height: master.height, alt: ref.alt, credit: ref.credit ?? null };
  };
  const byOrder = (a: { order: number; name: string }, b: { order: number; name: string }) =>
    a.order - b.order || a.name.localeCompare(b.name, "en");

  const occasionOrder = [...occasionsIn]
    .map((o) => ({ o, order: o.order ?? DEFAULT_ORDER, name: o.name }))
    .sort(byOrder)
    .map((x) => x.o);

  const pieces: Piece[] = piecesIn
    .map((p): Piece => {
      const explicit = p.occasions ?? [];
      const pulled = occasionOrder.filter((o) => !explicit.includes(o.slug) && pullsMatch(p, o.pulls)).map((o) => o.slug);
      return {
        code: p.code,
        slug: p.slug,
        name: p.name,
        localNames: p.localNames ?? [],
        collection: p.collection,
        type: p.type,
        styles: p.styles,
        occasions: explicit,
        stones: p.stones ?? [],
        photos: p.photos.map(photo),
        rent: p.rent,
        extraDayRent: p.extraDayRent,
        deposit: p.deposit,
        includes: p.includes ?? [],
        description: p.description,
        badges: p.badges ?? [],
        pairsWith: p.pairsWith ?? [],
        available: p.available,
        ...(p.addedOn !== undefined ? { addedOn: p.addedOn } : {}),
        order: p.order ?? DEFAULT_ORDER,
        matchedOccasions: [...explicit, ...pulled],
        path: `piece/${p.slug}/`,
      };
    })
    .sort(byOrder);
  const pieceByCode = new Map(pieces.map((p) => [p.code, p]));

  const looks: Look[] = looksIn
    .map((l): Look => {
      const members = l.pieces.map((code) => pieceByCode.get(code) as Piece);
      return {
        slug: l.slug,
        name: l.name,
        occasion: l.occasion,
        pieces: l.pieces,
        ...(l.setRent !== undefined ? { setRent: l.setRent } : {}),
        cover: l.cover ? photo(l.cover) : members[0].photos[0],
        story: l.story,
        order: l.order ?? DEFAULT_ORDER,
        totalRent: members.reduce((sum, p) => sum + p.rent, 0),
        totalDeposit: members.reduce((sum, p) => sum + p.deposit, 0),
        path: `looks/${l.slug}/`,
      };
    })
    .sort(byOrder);

  const occasions: Occasion[] = occasionsIn
    .map((o): Occasion => ({
      slug: o.slug,
      name: o.name,
      ...(o.localName !== undefined ? { localName: o.localName } : {}),
      blurb: o.blurb,
      image: photo(o.image),
      bookingPhrase: o.bookingPhrase,
      theme: o.theme,
      ...(o.pulls !== undefined ? { pulls: o.pulls } : {}),
      order: o.order ?? DEFAULT_ORDER,
      featured: o.featured ?? false,
      pieceCodes: pieces.filter((p) => p.matchedOccasions.includes(o.slug)).map((p) => p.code),
      lookSlugs: looks.filter((l) => l.occasion === o.slug).map((l) => l.slug),
      path: `occasions/${o.slug}/`,
    }))
    .sort(byOrder);

  const collections: Collection[] = collectionsIn
    .map((c): Collection => {
      const own = pieces.filter((p) => p.collection === c.slug);
      return {
        slug: c.slug,
        name: c.name,
        story: c.story,
        cover: photo(c.cover),
        accent: c.accent,
        order: c.order ?? DEFAULT_ORDER,
        featured: c.featured ?? false,
        pieceCodes: own.map((p) => p.code),
        minRent: own.length > 0 ? Math.min(...own.map((p) => p.rent)) : null,
        path: `collections/${c.slug}/`,
      };
    })
    .sort(byOrder);

  const home = content.home;
  const site: Site = {
    brand: content.brand,
    contact: content.contact,
    service: content.service,
    studio: content.studio,
    booking: content.booking,
    meter: content.meter,
    policies: content.policies,
    faq: content.faq,
    reviews: content.reviews,
    home: {
      eyebrow: home.eyebrow,
      headline: home.headline,
      sub: home.sub,
      heroPhoto: photo(home.heroPhoto),
      ...(home.glints !== undefined ? { glints: home.glints } : {}),
      promises: home.promises,
    },
    seo: content.seo,
    showDemoNotice: content.showDemoNotice,
    base,
    siteUrl,
    instagramUrl: content.contact.instagram === INSTAGRAM_PLACEHOLDER ? null : `https://www.instagram.com/${content.contact.instagram}/`,
    wordmark: content.brand.shortName ?? content.brand.name,
    ogCitySmall: advanceSum(content.service.city) > OG_CITY_MAX_EM,
  };

  return { site, collections, occasions, looks, pieces };
}
