import { CODE_RE, SLUG_RE } from "../lib/codes.ts";
import { ACCENTS, BADGES, FAQ_GROUPS, PIECE_TYPES, POLICY_IDS, STONES, STYLES, THEMES } from "./vocab.ts";

// Declarative field specs for every content file (design 4.3). Pure. validate.ts walks them in its
// spec pass, which gives every file the same wording for unknown keys, missing keys, types,
// lengths, list sizes, repeats, allowed values, whitespace, control characters and dates. What a
// field spec can't say (cross-field limits, references, files on disk) is the rule pass in
// validate.ts.
//
// `msg` replaces the generic message for a failed type, size, range or allowed value at that node,
// and may use {field}, {n} (the length or count found), {v} (the value found), {min}, {max} and
// {list}. Whitespace and control-character messages are never replaced. `reMsg` is the message
// when `re` doesn't match. References to other files (a piece's collection, a look's pieces) only
// get a loose text spec here, so the rule pass can answer with "Unknown …" and the allowed list.

export type Spec =
  | { t: "str"; min: number; max: number; re?: RegExp; reMsg?: string; msg?: string; opt?: true }
  | { t: "int"; min: number; max: number; msg?: string; opt?: true }
  | { t: "num"; min: number; max: number; msg?: string; opt?: true }
  | { t: "bool"; opt?: true }
  | { t: "enum"; of: readonly string[]; msg?: string; opt?: true }
  | { t: "date"; notFuture?: true; msg?: string; opt?: true } // "YYYY-MM-DD" and a real calendar date
  | { t: "list"; item: Spec; min: number; max: number; unique?: true; msg?: string; dupMsg?: string; opt?: true }
  | { t: "tuple"; items: readonly Spec[]; msg?: string; opt?: true } // fixed length, e.g. home.headline
  | { t: "photo"; opt?: true } // { src, alt, credit? } plus the photo rules
  | { t: "obj"; fields: Readonly<Record<string, Spec>>; opt?: true };

export type Fields = Readonly<Record<string, Spec>>;

export const CODE_MSG = '"{field}" must look like KN-H012: two capital letters, a hyphen, one or two capital letters and three digits.';
export const SLUG_MSG = '"{field}" must be 2–60 characters of a–z, 0–9 and single hyphens, like "temple-kemp".';

const code = { t: "str", min: 7, max: 8, re: CODE_RE, reMsg: CODE_MSG } as const;
const slug = { t: "str", min: 2, max: 60, re: SLUG_RE, reMsg: SLUG_MSG, msg: SLUG_MSG } as const;
/** A slug or code that names another file. The rule pass reports unknown values with the allowed list. */
const ref = { t: "str", min: 1, max: 60 } as const;
const order = { t: "int", min: 0, max: 999, opt: true } as const;
const flag = { t: "bool", opt: true } as const;

// content/site.json

const AREAS_MSG = '"service.areas" needs 1–30 unique area names of 2–40 characters.';
const TIERS_MSG = '"meter.tiers" must go up in grams and rent, and the last tier must reach maxGrams.';
const HEADLINE_MSG = '"home.headline" must be exactly 3 short lines of 1–12 characters.';
const GLINTS_MSG = '"home.glints" points must be [x, y] pairs between 0.05 and 0.95.';
const PROMISES_MSG = '"home.promises" must be exactly 4 lines of 4–48 characters.';

const headlineLine = { t: "str", min: 1, max: 12, msg: HEADLINE_MSG } as const;
const promise = { t: "str", min: 4, max: 48, msg: PROMISES_MSG } as const;
const glintValue = { t: "num", min: 0.05, max: 0.95, msg: GLINTS_MSG } as const;

export const SITE_SPEC = {
  brand: {
    t: "obj",
    fields: {
      name: { t: "str", min: 1, max: 30 },
      shortName: { t: "str", min: 1, max: 16, opt: true },
      tagline: { t: "str", min: 1, max: 80 },
      description: {
        t: "str",
        min: 50,
        max: 160,
        msg: '"brand.description" is used in link previews. Keep it to 50–160 characters (now {n}).',
      },
    },
  },
  contact: {
    t: "obj",
    fields: {
      whatsapp: {
        t: "str",
        min: 10,
        max: 15,
        re: /^[1-9]\d{9,14}$/,
        reMsg: '"contact.whatsapp" must be digits only, with the country code and no "+", like 919876543210.',
      },
      instagram: {
        t: "str",
        min: 1,
        max: 30,
        re: /^[a-z0-9._]{1,30}$/,
        reMsg: '"contact.instagram" must be an Instagram username without "@": a–z, 0–9, dot and underscore, up to 30 characters.',
      },
      phoneDisplay: {
        t: "str",
        min: 6,
        max: 20,
        re: /^[0-9 +-]+$/,
        reMsg: '"contact.phoneDisplay" may only contain digits, spaces, + and -.',
        opt: true,
      },
    },
  },
  service: {
    t: "obj",
    fields: {
      city: { t: "str", min: 1, max: 40 },
      areas: {
        t: "list",
        item: { t: "str", min: 2, max: 40, msg: AREAS_MSG },
        min: 1,
        max: 30,
        unique: true,
        msg: AREAS_MSG,
        dupMsg: AREAS_MSG,
      },
      hours: { t: "str", min: 1, max: 80 },
      delivery: { t: "bool" },
      pickup: { t: "bool" },
    },
  },
  studio: {
    t: "obj",
    fields: {
      enabled: { t: "bool" },
      name: { t: "str", min: 1, max: 60, opt: true },
      address: { t: "str", min: 10, max: 200, opt: true },
      mapsUrl: { t: "str", min: 12, max: 300, opt: true }, // https and the host: rule pass
      hours: { t: "str", min: 1, max: 80, opt: true },
      note: { t: "str", min: 1, max: 200, opt: true },
    },
  },
  booking: {
    t: "obj",
    fields: {
      rentalDays: { t: "int", min: 1, max: 7 },
      advancePercent: { t: "int", min: 0, max: 100 },
    },
  },
  meter: {
    t: "obj",
    fields: {
      goldRate22kPerGram: {
        t: "int",
        min: 1000,
        max: 50000,
        msg: '"meter.goldRate22kPerGram" must be the 22K rate in whole rupees per gram (1,000–50,000).',
      },
      goldRateDate: { t: "date", notFuture: true, msg: '"meter.goldRateDate" must be a real date in YYYY-MM-DD, not in the future.' },
      minGrams: { t: "int", min: 1, max: 1000 },
      maxGrams: { t: "int", min: 1, max: 1000 },
      stepGrams: { t: "int", min: 1, max: 1000 },
      defaultGrams: { t: "int", min: 1, max: 1000 },
      tiers: {
        t: "list",
        item: {
          t: "obj",
          fields: {
            uptoGrams: { t: "int", min: 1, max: 1000, msg: TIERS_MSG },
            rent: { t: "int", min: 1, max: 100000, msg: TIERS_MSG },
            label: { t: "str", min: 4, max: 60 },
          },
        },
        min: 1,
        max: 6,
        msg: TIERS_MSG,
      },
    },
  },
  policies: {
    t: "list",
    item: {
      t: "obj",
      fields: {
        id: { t: "enum", of: POLICY_IDS },
        title: { t: "str", min: 2, max: 40 },
        body: { t: "list", item: { t: "str", min: 20, max: 400 }, min: 1, max: 4 },
      },
    },
    min: 0,
    max: 12, // exactly one of each id: rule pass
  },
  faq: {
    t: "list",
    item: {
      t: "obj",
      fields: {
        group: { t: "enum", of: FAQ_GROUPS },
        q: { t: "str", min: 5, max: 140 },
        a: { t: "list", item: { t: "str", min: 10, max: 500 }, min: 1, max: 3 },
      },
    },
    min: 1,
    max: 40,
  },
  reviews: {
    t: "list",
    item: {
      t: "obj",
      fields: {
        quote: { t: "str", min: 20, max: 160 }, // set at title size on the function card (1.10)
        name: { t: "str", min: 1, max: 30 },
        occasion: ref,
        area: { t: "str", min: 1, max: 30 },
      },
    },
    min: 0,
    max: 6,
  },
  home: {
    t: "obj",
    fields: {
      eyebrow: { t: "str", min: 1, max: 48 }, // at most 2 lines in the hero (1.10)
      headline: { t: "tuple", items: [headlineLine, headlineLine, headlineLine], msg: HEADLINE_MSG },
      sub: { t: "str", min: 20, max: 100 }, // at most 3 lines in the laptop hero (1.10)
      heroPhoto: { t: "photo" },
      glints: {
        t: "list",
        item: { t: "tuple", items: [glintValue, glintValue], msg: GLINTS_MSG },
        min: 0,
        max: 12,
        msg: GLINTS_MSG,
        opt: true,
      },
      promises: { t: "tuple", items: [promise, promise, promise, promise], msg: PROMISES_MSG },
    },
  },
  seo: {
    t: "obj",
    fields: {
      indexable: { t: "bool" },
      homeTitle: { t: "str", min: 10, max: 60 },
    },
  },
  showDemoNotice: { t: "bool" },
  todo: {
    t: "list",
    item: { t: "str", min: 19, max: 300, re: /^TODO\(personalize\):/, reMsg: 'Each "todo" entry must start with "TODO(personalize):".' },
    min: 0,
    max: 50,
  },
} as const satisfies Fields;

// content/collections/<slug>.json

export const COLLECTION_SPEC = {
  slug,
  name: { t: "str", min: 2, max: 40 },
  story: { t: "str", min: 20, max: 160 },
  cover: { t: "photo" },
  accent: { t: "enum", of: ACCENTS },
  order,
  featured: flag, // featured collections make up the home runway (all of them when none is)
  demo: flag,
} as const satisfies Fields;

// content/occasions/<slug>.json

const PULLS_MSG = '"pulls" needs at least one of types, styles or stones, using known values.';
const BOOKING_PHRASE_MSG =
  '"bookingPhrase" finishes the sentence "I\'d like to book these for …", like "my half-saree function" (3–40 characters, lowercase start).';

export const OCCASION_SPEC = {
  slug,
  name: { t: "str", min: 2, max: 40 },
  localName: { t: "str", min: 1, max: 80, opt: true },
  blurb: { t: "str", min: 20, max: 200 },
  image: { t: "photo" },
  bookingPhrase: { t: "str", min: 3, max: 40, re: /^[a-z]/, reMsg: BOOKING_PHRASE_MSG, msg: BOOKING_PHRASE_MSG },
  theme: { t: "enum", of: THEMES },
  pulls: {
    t: "obj",
    fields: {
      types: { t: "list", item: { t: "enum", of: PIECE_TYPES, msg: PULLS_MSG }, min: 0, max: 14, unique: true, msg: PULLS_MSG, opt: true },
      styles: { t: "list", item: { t: "enum", of: STYLES, msg: PULLS_MSG }, min: 0, max: 8, unique: true, msg: PULLS_MSG, opt: true },
      stones: { t: "list", item: { t: "enum", of: STONES, msg: PULLS_MSG }, min: 0, max: 5, unique: true, msg: PULLS_MSG, opt: true },
    },
    opt: true,
  },
  order,
  featured: flag, // the home picker opens on the first featured occasion
  demo: flag,
} as const satisfies Fields;

// content/looks/<slug>.json

export const LOOK_SPEC = {
  slug,
  name: { t: "str", min: 2, max: 60 },
  occasion: ref,
  pieces: { t: "list", item: ref, min: 2, max: 12, unique: true, msg: "A look needs 2–12 pieces." },
  setRent: { t: "int", min: 1, max: 1000000, opt: true }, // below the pieces' total: rule pass
  cover: { t: "photo", opt: true },
  story: { t: "str", min: 20, max: 200 },
  order,
  demo: flag,
} as const satisfies Fields;

// content/pieces/<code in lowercase>.json

const LOCAL_NAMES_MSG = '"localNames" takes up to 4 names of 2–40 characters.';
const STYLES_MSG = '"styles" needs 1–3 of: {list}.';
const STONES_MSG = '"stones" may only use: ruby, emerald, pearl, white, multi.';
const BADGES_MSG = '"badges" may use up to 2 of: new, bridal-favourite, dance-ready, featherlight.';

export const PIECE_SPEC = {
  code,
  slug,
  name: { t: "str", min: 2, max: 60 },
  localNames: {
    t: "list",
    item: { t: "str", min: 2, max: 40, msg: LOCAL_NAMES_MSG },
    min: 0,
    max: 4,
    unique: true,
    msg: LOCAL_NAMES_MSG,
    opt: true,
  },
  collection: ref, // must name an existing collection (rule pass)
  type: { t: "enum", of: PIECE_TYPES },
  styles: { t: "list", item: { t: "enum", of: STYLES, msg: STYLES_MSG }, min: 1, max: 3, unique: true, msg: STYLES_MSG },
  occasions: { t: "list", item: ref, min: 0, max: 10, unique: true, opt: true },
  stones: { t: "list", item: { t: "enum", of: STONES, msg: STONES_MSG }, min: 0, max: 5, unique: true, msg: STONES_MSG, opt: true },
  photos: { t: "list", item: { t: "photo" }, min: 1, max: 6, msg: "Add 1–6 photos." },
  rent: { t: "int", min: 1, max: 100000, msg: '"rent" must be a whole number of rupees above 0 (got {v}).' },
  extraDayRent: { t: "int", min: 1, max: 100000 }, // ≤ rent (rule pass)
  deposit: { t: "int", min: 1, max: 500000 }, // ≥ rent (rule pass)
  includes: { t: "list", item: { t: "str", min: 2, max: 80 }, min: 0, max: 12, opt: true }, // ≥ 2 for a full set (rule pass)
  description: { t: "str", min: 20, max: 400 }, // one paragraph: line breaks are control characters
  badges: { t: "list", item: { t: "enum", of: BADGES, msg: BADGES_MSG }, min: 0, max: 2, unique: true, msg: BADGES_MSG, opt: true },
  pairsWith: { t: "list", item: ref, min: 0, max: 6, unique: true, opt: true },
  available: { t: "bool" },
  addedOn: { t: "date", notFuture: true, msg: '"addedOn" must be a real date in YYYY-MM-DD, not in the future.', opt: true },
  order,
  demo: flag,
} as const satisfies Fields;

// configs/site.json (base and siteUrl; their agreement is a rule-pass check)

export const CONFIG_SPEC = {
  base: { t: "str", min: 1, max: 100 },
  siteUrl: { t: "str", min: 10, max: 300 },
} as const satisfies Fields;
