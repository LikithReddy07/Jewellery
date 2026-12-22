// Allowlists for content values (design 4.3), each declared once with `as const`. The union types
// in content.types.ts are derived from these arrays, so an allowed value lives in one place.
// Pure: shared by the validator in the build plugin and by the app.

export const PIECE_TYPES = [
  "full-set",
  "long-haram",
  "necklace",
  "kasu-mala",
  "mango-mala",
  "earrings",
  "maang-tikka",
  "vaddanam",
  "vanki",
  "bangles",
  "nath",
  "jada-billa",
  "anklets",
  "groom-mala",
] as const;

export const STYLES = ["temple", "kemp", "antique", "nakshi", "guttapusalu", "kundan-jadau", "ad-cz", "victorian"] as const;

export const STONES = ["ruby", "emerald", "pearl", "white", "multi"] as const;

export const BADGES = ["new", "bridal-favourite", "dance-ready", "featherlight"] as const;

/** Occasion themes (design 1.2). */
export const THEMES = ["kumkum", "rani", "haldi", "peacock", "mehendi", "night", "lotus"] as const;

/** Collection accents (design 1.2). */
export const ACCENTS = ["ruby", "emerald", "pearl", "gold", "rani", "peacock"] as const;

/** Every policy appears exactly once in content/site.json. */
export const POLICY_IDS = ["deposit", "damage", "late-return", "cancellation", "id-check", "cleaning"] as const;

export const FAQ_GROUPS = ["booking", "money", "delivery", "care"] as const;

// Labels for filters, chips and badges, in the customers' words (PLAN 2.3).

export const TYPE_LABELS = {
  "full-set": "Full set",
  "long-haram": "Long haara",
  necklace: "Necklace & choker",
  "kasu-mala": "Kasina sara",
  "mango-mala": "Mango necklace",
  earrings: "Jhumkis & earrings",
  "maang-tikka": "Forehead pendant",
  vaddanam: "Daabu",
  vanki: "Vanki",
  bangles: "Bangles & kadagas",
  nath: "Nose ring",
  "jada-billa": "Braid ornament",
  anklets: "Anklets",
  "groom-mala": "Groom's necklace",
} as const satisfies Record<(typeof PIECE_TYPES)[number], string>;

export const STYLE_LABELS = {
  temple: "Temple",
  kemp: "Kemp",
  antique: "Antique",
  nakshi: "Engraved",
  guttapusalu: "Pearl cluster",
  "kundan-jadau": "Kundan & jadau",
  "ad-cz": "AD & CZ",
  victorian: "Victorian",
} as const satisfies Record<(typeof STYLES)[number], string>;

export const STONE_LABELS = {
  ruby: "Ruby",
  emerald: "Emerald",
  pearl: "Pearl",
  white: "White stones",
  multi: "Multicolour",
} as const satisfies Record<(typeof STONES)[number], string>;

export const BADGE_LABELS = {
  new: "New",
  "bridal-favourite": "Bridal favourite",
  "dance-ready": "Dance-ready",
  featherlight: "Featherlight",
} as const satisfies Record<(typeof BADGES)[number], string>;

/** The FAQ page's group titles (design 1.10 FAQ). */
export const FAQ_GROUP_LABELS = {
  booking: "Booking",
  money: "Money",
  delivery: "Delivery and returns",
  care: "Care",
} as const satisfies Record<(typeof FAQ_GROUPS)[number], string>;
