import type { ACCENTS, BADGES, FAQ_GROUPS, PIECE_TYPES, POLICY_IDS, STONES, STYLES, THEMES } from "./vocab.ts";

// Content types (design 4.2). The raw *Content interfaces are what the JSON files hold; the
// normalized interfaces below them are all the app ever sees, through virtual:catalog.
// schema.ts describes the same fields as data. Keeping the two in step is a review item, and
// validateContent() only casts a file to its type after the spec pass has accepted it.

export type IsoDate = string; // "YYYY-MM-DD"

export type PieceType = (typeof PIECE_TYPES)[number];
export type Style = (typeof STYLES)[number];
export type Stone = (typeof STONES)[number];
export type Badge = (typeof BADGES)[number];
export type Theme = (typeof THEMES)[number];
export type Accent = (typeof ACCENTS)[number];
export type PolicyId = (typeof POLICY_IDS)[number];
export type FaqGroup = (typeof FAQ_GROUPS)[number];

/** A photo as written in JSON. `src` is relative to public/ and names the 1200w master. */
export interface PhotoRef {
  src: string;
  alt: string;
  credit?: string;
}

/** A photo as the app renders it: URLs under the base, and only the variants that exist. */
export interface Photo {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  credit: string | null;
}

export interface SiteContent {
  /** `shortName` (1–16 characters) replaces `name` in the header and link-preview wordmark (review finding 6). */
  brand: { name: string; shortName?: string; tagline: string; description: string };
  contact: { whatsapp: string; instagram: string; phoneDisplay?: string };
  service: { city: string; areas: string[]; hours: string; delivery: boolean; pickup: boolean };
  studio: { enabled: boolean; name?: string; address?: string; mapsUrl?: string; hours?: string; note?: string };
  booking: { rentalDays: number; advancePercent: number };
  meter: {
    goldRate22kPerGram: number;
    goldRateDate: IsoDate;
    minGrams: number;
    maxGrams: number;
    stepGrams: number;
    defaultGrams: number;
    tiers: Array<{ uptoGrams: number; rent: number; label: string }>;
  };
  policies: Array<{ id: PolicyId; title: string; body: string[] }>;
  faq: Array<{ group: FaqGroup; q: string; a: string[] }>;
  reviews: Array<{ quote: string; name: string; occasion: string; area: string }>;
  home: {
    eyebrow: string;
    headline: [string, string, string];
    sub: string;
    heroPhoto: PhotoRef;
    glints?: Array<[number, number]>;
    promises: [string, string, string, string];
  };
  seo: { indexable: boolean; homeTitle: string };
  showDemoNotice: boolean;
  todo: string[];
}

export interface CollectionContent {
  slug: string;
  name: string;
  story: string;
  cover: PhotoRef;
  accent: Accent;
  order?: number;
  featured?: boolean;
  demo?: boolean;
}

export interface OccasionContent {
  slug: string;
  name: string;
  localName?: string;
  blurb: string;
  image: PhotoRef;
  bookingPhrase: string;
  theme: Theme;
  pulls?: { types?: PieceType[]; styles?: Style[]; stones?: Stone[] };
  order?: number;
  featured?: boolean;
  demo?: boolean;
}

export interface LookContent {
  slug: string;
  name: string;
  occasion: string;
  pieces: string[];
  setRent?: number;
  cover?: PhotoRef;
  story: string;
  order?: number;
  demo?: boolean;
}

export interface PieceContent {
  code: string;
  slug: string;
  name: string;
  localNames?: string[];
  collection: string;
  type: PieceType;
  styles: Style[];
  occasions?: string[];
  stones?: Stone[];
  photos: PhotoRef[];
  rent: number;
  extraDayRent: number;
  deposit: number;
  includes?: string[];
  description: string;
  badges?: Badge[];
  pairsWith?: string[];
  available: boolean;
  addedOn?: IsoDate;
  order?: number;
  demo?: boolean;
}

// Normalized catalog. Paths are relative to the base and end in "/".

export interface Piece extends Omit<PieceContent, "photos" | "order" | "demo"> {
  photos: Photo[];
  order: number;
  localNames: string[];
  occasions: string[];
  stones: Stone[];
  includes: string[];
  badges: Badge[];
  pairsWith: string[];
  /** The explicit occasions, then every occasion whose `pulls` match the piece. */
  matchedOccasions: string[];
  path: string; // "piece/<slug>/"
}

export interface Collection extends Omit<CollectionContent, "cover" | "order" | "demo"> {
  cover: Photo;
  order: number;
  featured: boolean;
  pieceCodes: string[];
  /** null while the collection has no pieces yet. */
  minRent: number | null;
  path: string;
}

export interface Occasion extends Omit<OccasionContent, "image" | "order" | "demo"> {
  image: Photo;
  order: number;
  featured: boolean;
  pieceCodes: string[];
  lookSlugs: string[];
  path: string;
}

export interface Look extends Omit<LookContent, "cover" | "order" | "demo"> {
  cover: Photo;
  order: number;
  totalRent: number;
  totalDeposit: number;
  path: string;
}

export interface Site extends Omit<SiteContent, "home" | "todo"> {
  home: Omit<SiteContent["home"], "heroPhoto"> & { heroPhoto: Photo };
  base: string;
  siteUrl: string;
  /** null while contact.instagram is the placeholder, so the link is never shown. */
  instagramUrl: string | null;
  /** The header and link-preview wordmark: brand.shortName, else brand.name (review finding 6). */
  wordmark: string;
  /** service.city is wider than 6.3em in the display face, so the OG template sets it at 22px, not 30px (finding 6). */
  ogCitySmall: boolean;
}

export interface Catalog {
  site: Site;
  collections: Collection[];
  occasions: Occasion[];
  looks: Look[];
  pieces: Piece[];
}

export interface Issue {
  /** Repository-relative file, for example "content/pieces/kn-h012.json". */
  file: string;
  /** Field path inside the file, for example "photos[0].alt". Empty for whole-file issues. */
  path: string;
  message: string;
  severity: "error" | "warn";
}

/** content/brand/og-base.json, written by npm run og-base (or npm run photos -- --og-base with interim: true). Design 5.4. */
export interface OgBaseRecord {
  brandName: string;
  tagline: string;
  city: string;
  capturedOn: IsoDate;
  interim?: boolean;
}

/** A look's current offer, from lookOffer() in src/lib/looks.ts (design 6.10). */
export type LookOffer =
  | { kind: "set"; setRent: number; total: number; saving: number; free: string[] } // every piece available, setRent present
  | { kind: "plain"; total: number; free: string[] } // every piece available, no setRent
  | { kind: "partial"; free: string[]; out: string[] } // some pieces booked out
  | { kind: "out"; out: string[] }; // every piece booked out
