// Identity and photo-path formats (design 4.3, 11.2). One definition, shared by the content
// validator, the share-link and storage parsers, and the build plugin, so a code that is valid in
// content is the only kind accepted from URLs and storage. Pure.

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/; // 2–60 chars, checked separately
export const CODE_RE = /^[A-Z]{2}-[A-Z]{1,2}\d{3}$/; // e.g. KN-H012, KN-NT001
export const PHOTO_RE = /^photos\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/;

/** The resized copies `npm run photos` writes next to every master, widest first (design 9.2). */
export const VARIANT_WIDTHS = [800, 480, 240] as const;
const VARIANT_SUFFIX_RE = /-(?:240|480|800)w\.webp$/;

export function isSlug(value: unknown): value is string {
  return typeof value === "string" && value.length >= 2 && value.length <= 60 && SLUG_RE.test(value);
}

export function isCode(value: unknown): value is string {
  return typeof value === "string" && CODE_RE.test(value);
}

/** The content file name for a piece: KN-H012 lives in content/pieces/kn-h012.json. */
export function pieceFileName(code: string): string {
  return code.toLowerCase();
}

/** "photos/x/name.webp" → "photos/x/name-480w.webp". */
export function variantSrc(master: string, width: number): string {
  return master.replace(/\.webp$/, `-${width}w.webp`);
}

/** True when a photo path names a resized copy rather than its master. */
export function isVariantSrc(src: string): boolean {
  return VARIANT_SUFFIX_RE.test(src);
}

/** "photos/x/name-480w.webp" → "photos/x/name.webp". */
export function masterSrc(src: string): string {
  return src.replace(VARIANT_SUFFIX_RE, ".webp");
}
