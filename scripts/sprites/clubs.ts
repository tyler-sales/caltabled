import { Canvas, SIZE } from "./canvas";
import { MOTIF_ART } from "./motif-art";
import type { Motif } from "./motifs";
import { CLEAR, RAMPS, type Look, type RampName } from "./palette";

/** Small extras for the emptiest corner, so clubs sharing a motif differ in shape too. */
const BADGES: readonly (readonly string[])[] = [
  ["..E..", "..E..", "EEwEE", "..E..", "..E.."], // spark
  [".EE.", "EFFF", "FFFG", ".GG."], // dot
  ["..E..", ".EFF.", "EFFFG", ".FFG.", "..G.."], // diamond
  ["..EE..", "..FF..", "EFFFFF", "FFFFFG", "..FF..", "..GG.."], // plus
];

const ACCENTS = Object.keys(RAMPS) as RampName[];

export type ClubLook = Look & { badge: number };

/** FNV-1a with a final mix, so similar slugs land far apart. */
export function hashSlug(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) h = Math.imul(h ^ slug.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function lookForSlug(slug: string): ClubLook {
  const hash = hashSlug(slug);
  const accent = hash % ACCENTS.length;
  // Step 1 to 7 places on: never the accent itself
  const detail = (accent + 1 + ((hash >>> 8) % (ACCENTS.length - 1))) % ACCENTS.length;
  return { accent: ACCENTS[accent], detail: ACCENTS[detail], badge: (hash >>> 16) % BADGES.length };
}

/**
 * Looks for a whole set of clubs. The hash decides; when two clubs share both
 * motif and accent, the later slug moves on to the next free accent. Past eight
 * clubs per motif, accents repeat with a different detail color and badge.
 */
export function assignLooks(clubs: readonly { slug: string; motif: Motif }[]): Map<string, ClubLook> {
  const looks = new Map<string, ClubLook>();
  const taken = new Set<string>();
  const size = ACCENTS.length;
  for (const { slug, motif } of [...clubs].sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    const first = lookForSlug(slug);
    const accent = ACCENTS.indexOf(first.accent);
    const gap = (ACCENTS.indexOf(first.detail) - accent + size) % size;
    let look = first;
    for (let step = 0; step < size * (size - 1); step++) {
      const round = Math.floor(step / size);
      const nextGap = ((gap - 1 + round) % (size - 1)) + 1;
      look = {
        accent: ACCENTS[(accent + step) % size],
        detail: ACCENTS[(accent + step + nextGap) % size],
        badge: (first.badge + round) % BADGES.length,
      };
      if (!taken.has(round === 0 ? `${motif}/${look.accent}` : `${motif}/${look.accent}/${look.detail}`)) break;
    }
    taken.add(`${motif}/${look.accent}`).add(`${motif}/${look.accent}/${look.detail}`);
    looks.set(slug, look);
  }
  return looks;
}

/** Subjects that fill every corner go without a badge; their two colors still vary. */
function addBadge(canvas: Canvas, badge: readonly string[]): void {
  const right = SIZE - 2 - badge[0].length;
  const bottom = SIZE - 2 - badge.length;
  const options = [[right, 2], [2, 2], [right, bottom], [2, bottom]].map(([x, y]) => {
    const layer = new Canvas().part((p) => p.stamp(x, y, badge));
    const overlap = layer.px.filter((ink, i) => ink !== CLEAR && canvas.px[i] !== CLEAR).length;
    // Breathing room: how much of the subject lies next to the badge
    const crowding = canvas.px.filter((ink, i) => {
      const [dx, dy] = [(i % SIZE) - x + 2, Math.floor(i / SIZE) - y + 2];
      return ink !== CLEAR && dx >= 0 && dy >= 0 && dx < badge[0].length + 4 && dy < badge.length + 4;
    }).length;
    return { layer, overlap, crowding };
  });
  const best = options.reduce((a, b) => (b.overlap - a.overlap || b.crowding - a.crowding) < 0 ? b : a);
  if (best.overlap === 0) canvas.blit(best.layer);
}

/** The finished club sprite as RGBA pixels. */
export function drawClub(motif: Motif, look: ClubLook): Uint8Array {
  const canvas = MOTIF_ART[motif]();
  addBadge(canvas, BADGES[look.badge]);
  return canvas.toRgba(look);
}
