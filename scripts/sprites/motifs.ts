/**
 * The icon motifs a club can use as its `sprite_motif`. Each says something
 * about what a club DOES, never what its logo looks like.
 */
export const MOTIFS = [
  "laptop",
  "brain",
  "briefcase",
  "robot",
  "palette",
  "chart",
  "coins",
  "rocket",
  "circuit",
  "gamepad",
  "phone",
  "cloud",
  "shield",
  "satellite",
  "drone",
  "car",
  "vr_headset",
  "dna",
  "heart_hands",
  "globe",
  "lightbulb",
  "megaphone",
  "magnifier",
  "blocks",
  "sticky_notes",
  "cube",
  "chat_bubbles",
  "graduation_cap",
  "handshake",
  "whiteboard",
  "leaf",
  "gears",
  "music",
  "film",
] as const;

export type Motif = (typeof MOTIFS)[number];

/** Drawn when a club file has no motif, or one that isn't in the list. */
export const FALLBACK_MOTIF: Motif = "lightbulb";

export function isMotif(value: unknown): value is Motif {
  return typeof value === "string" && (MOTIFS as readonly string[]).includes(value);
}
