/**
 * Review sheets: every sprite at 8x on white and on near-black.
 *   npx tsx scripts/sprites/sheet.ts [quiz/clock motifs/robot ...]
 * Written to .data/sprite-sheets/ (gitignored).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SIZE, type Canvas } from "./canvas";
import { assignLooks, drawClub } from "./clubs";
import { ICON_ART } from "./icon-art";
import { MOTIF_ART } from "./motif-art";
import { MOTIFS } from "./motifs";
import { encodePng } from "./png";
import { QUIZ_ART } from "./quiz-art";

const OUT = path.join(".data", "sprite-sheets");
const BACKGROUNDS = [[255, 255, 255], [17, 17, 17]] as const;

/** Pastes 32x32 RGBA sprites into a grid, each on both backgrounds side by side. */
export function contactSheet(sprites: readonly Uint8Array[], scale = 8, perRow = 3): Buffer {
  const cell = SIZE * scale;
  const width = cell * 2 * perRow;
  const height = cell * Math.ceil(sprites.length / perRow);
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const column = Math.floor(x / cell);
      const sprite = sprites[Math.floor(y / cell) * perRow + Math.floor(column / 2)];
      const at = (Math.floor((y % cell) / scale) * SIZE + Math.floor((x % cell) / scale)) * 4;
      const color = sprite?.[at + 3] ? sprite.subarray(at, at + 3) : BACKGROUNDS[column % 2];
      out.set([...color, 255], (y * width + x) * 4);
    }
  return encodePng(width, height, out);
}

function main(names: string[]) {
  mkdirSync(OUT, { recursive: true });
  const groups: Record<string, Record<string, () => Canvas>> = { quiz: QUIZ_ART, motifs: MOTIF_ART, icon: ICON_ART };
  if (names.length) {
    const sprites = names.map((name) => {
      const [group, key] = name.split("/");
      return groups[group][key]().toRgba();
    });
    writeFileSync(path.join(OUT, "pick.png"), contactSheet(sprites));
    return;
  }
  for (const [group, art] of Object.entries(groups)) {
    const keys = Object.keys(art);
    for (let i = 0; i < keys.length; i += 9) {
      const file = path.join(OUT, `${group}-${i / 9 + 1}.png`);
      writeFileSync(file, contactSheet(keys.slice(i, i + 9).map((key) => art[key]().toRgba())));
      console.log(`${file}: ${keys.slice(i, i + 9).join(", ")}`);
    }
  }
  // Every motif as four made-up clubs, to check that accents and badges hold up
  const clubs = MOTIFS.flatMap((motif) => [0, 1, 2, 3].map((n) => ({ slug: `sample-${motif}-${n}`, motif })));
  const looks = assignLooks(clubs);
  const drawn = clubs.map(({ slug, motif }) => drawClub(motif, looks.get(slug)!));
  for (let i = 0; i < drawn.length; i += 48) writeFileSync(path.join(OUT, `clubs-${i / 48 + 1}.png`), contactSheet(drawn.slice(i, i + 48), 4, 8));
}

if (process.argv[1]?.endsWith("sheet.ts")) main(process.argv.slice(2));
