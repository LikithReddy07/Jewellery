// Advance widths of the display face, so the build can tell when author text won't fit (design 1.4,
// 4.3). Pure.
//
// Bodoni Moda at wght 500, opsz 96, in em, generated with fontTools 4.61.1 from
// @fontsource-variable/bodoni-moda@5.3.1/files/bodoni-moda-latin-opsz-normal.woff2 (unitsPerEm 2000):
// instancer.instantiateVariableFont(font, { "wght": 500, "opsz": 96 }), then each hmtx advance
// ÷ unitsPerEm, rounded to 3 places. The opsz 64 instance (phones) differs by at most 0.002em per
// glyph, so one table serves every width. Regenerate it only when the font package version changes
// (docs/CONTENT_GUIDE.md, "If the display font changes").

export const DISPLAY_ADVANCE: Readonly<Record<string, number>> = {
  " ": 0.25, "!": 0.333, "\"": 0.4, "#": 0.629, "$": 0.566, "%": 1.006, "&": 0.82, "'": 0.216, "(": 0.364, ")": 0.365,
  "*": 0.631, "+": 0.529, ",": 0.232, "-": 0.359, ".": 0.216, "/": 0.519, "0": 0.63, "1": 0.452, "2": 0.564,
  "3": 0.534, "4": 0.607, "5": 0.509, "6": 0.574, "7": 0.514, "8": 0.564, "9": 0.574, ":": 0.214, ";": 0.232,
  "<": 0.559, "=": 0.559, ">": 0.559, "?": 0.559, "@": 1.01, "A": 0.75, "B": 0.648, "C": 0.677, "D": 0.716, "E": 0.595,
  "F": 0.574, "G": 0.724, "H": 0.752, "I": 0.378, "J": 0.453, "K": 0.703, "L": 0.581, "M": 0.843, "N": 0.736,
  "O": 0.734, "P": 0.631, "Q": 0.734, "R": 0.709, "S": 0.569, "T": 0.644, "U": 0.704, "V": 0.748, "W": 1.006,
  "X": 0.746, "Y": 0.713, "Z": 0.566, "[": 0.333, "\\": 0.519, "]": 0.333, "^": 0.544, "_": 0.559, "`": 0.5,
  "a": 0.539, "b": 0.606, "c": 0.511, "d": 0.606, "e": 0.528, "f": 0.39, "g": 0.594, "h": 0.59, "i": 0.292, "j": 0.301,
  "k": 0.604, "l": 0.324, "m": 0.855, "n": 0.59, "o": 0.554, "p": 0.606, "q": 0.606, "r": 0.441, "s": 0.446,
  "t": 0.347, "u": 0.59, "v": 0.559, "w": 0.785, "x": 0.563, "y": 0.567, "z": 0.469, "{": 0.288, "|": 0.23, "}": 0.288,
  "~": 0.688, "‘": 0.231, "’": 0.231, "“": 0.442, "”": 0.442, "–": 0.54, "—": 0.784, "…": 0.65, "·": 0.214,
};
export const UNKNOWN_ADVANCE = 0.75; // anything else (accented letters, Indic scripts): errs wide

/** The sum of the advances, without tracking. Split letters render without kerning, so this is the rendered width. */
export function advanceSum(text: string): number {
  return [...text].reduce((sum, ch) => sum + (DISPLAY_ADVANCE[ch] ?? UNKNOWN_ADVANCE), 0);
}

// Hero headline (1.4 "Headline fit"): the binding case is 1024 wide and 820px or taller, 4.147em.
export const HEADLINE_TRACKING = -0.02; // em, the display-xl letter-spacing (1.4)
export const HEADLINE_MAX_EM = 4.12;

export function displayWidth(line: string): number {
  const chars = [...line];
  return advanceSum(line) + HEADLINE_TRACKING * (chars.length - 1);
}

// Wordmark (1.4; review finding 6): brand.shortName ?? brand.name in uppercase, Display 500.
// CSS letter-spacing follows every letter, the last one included, so the tracking counts n times.
export const WORDMARK_FIT = {
  /** 18px in the phone header, next to two 44px buttons: 207px. */
  phone: { tracking: 0.28, maxEm: 11.5 },
  /** 48px across the centre 630px square of the link-preview image: 600px. */
  og: { tracking: 0.24, maxEm: 12.5 },
} as const;

export function wordmarkWidth(name: string, tracking: number): number {
  const upper = name.toUpperCase();
  return advanceSum(upper) + tracking * [...upper].length;
}

/** service.city in the OG image's right panel (190px at 30px). Wider cities are set at 22px (finding 6). */
export const OG_CITY_MAX_EM = 6.3;
