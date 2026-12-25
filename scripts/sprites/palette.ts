/**
 * One shared palette for every sprite. Each color has a one-character "ink"
 * so drawings can be ASCII grids. Ramps shift hue as they darken: highlights
 * lean warm, shadows lean toward navy and plum.
 */
export type Rgb = readonly [number, number, number];

const hex = (value: string): Rgb => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
];

/** Transparent pixel. */
export const CLEAR = ".";

const COLORS = {
  // Outlines: navy, never black. K is the lit (top left) edge.
  k: "#131f4a",
  K: "#30468c",
  // Blues
  "1": "#b5e3fb",
  "2": "#5ea6ec",
  "3": "#2c62c4",
  "4": "#002676",
  // Neutrals
  w: "#fffdf6",
  x: "#d6deee",
  y: "#98a6c8",
  z: "#5c6a96",
  // Gold
  a: "#fff0a6",
  b: "#fdc23e",
  c: "#e08a2c",
  d: "#9c4a22",
  // Red
  e: "#ff9c80",
  f: "#de4a52",
  g: "#8f2656",
  // Green
  h: "#bce67c",
  i: "#4db05e",
  j: "#1c7263",
  // Brown and skin
  l: "#fcdcb4",
  m: "#dfa06c",
  o: "#a3633f",
  q: "#623547",
  // Purple
  p: "#d2b0f7",
  r: "#8c62d4",
  t: "#4d3596",
  // Only used by accent ramps
  "5": "#9df0dc",
  "6": "#2bb5ab",
  "7": "#ffc3dc",
  "8": "#e8629f",
} as const;

export type Ink = keyof typeof COLORS;

export const PALETTE = Object.fromEntries(
  Object.entries(COLORS).map(([ink, value]) => [ink, hex(value)]),
) as Record<Ink, Rgb>;

/** Highlight, base, shade, deep shade. */
export type Ramp = readonly [Ink, Ink, Ink, Ink];

export const RAMPS = {
  blue: ["1", "2", "3", "4"],
  gold: ["a", "b", "c", "d"],
  red: ["e", "f", "g", "q"],
  green: ["h", "i", "j", "4"],
  purple: ["p", "r", "t", "4"],
  teal: ["5", "6", "j", "4"],
  pink: ["7", "8", "g", "q"],
  orange: ["l", "c", "d", "q"],
} as const satisfies Record<string, Ramp>;

export type RampName = keyof typeof RAMPS;

/**
 * Motifs draw with two swappable slots instead of fixed colors:
 * A B C D = accent (highlight to deep), E F G = detail (highlight, base, shade).
 */
export type Look = { accent: RampName; detail: RampName };

export const DEFAULT_LOOK: Look = { accent: "blue", detail: "gold" };

export function resolveInk(ink: string, look: Look): Ink {
  const accent = "ABCD".indexOf(ink);
  if (accent >= 0) return RAMPS[look.accent][accent];
  const detail = "EFG".indexOf(ink);
  if (detail >= 0) return RAMPS[look.detail][detail];
  if (ink in COLORS) return ink as Ink;
  throw new Error(`Unknown ink "${ink}"`);
}
