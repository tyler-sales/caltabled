/**
 * Writes every sprite: quiz art, one icon per club, and the favicon.
 *   npm run sprites
 * The output depends only on the drawings and the club files.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { SIZE } from "./canvas";
import { assignLooks, drawClub } from "./clubs";
import { ICON_ART } from "./icon-art";
import { FALLBACK_MOTIF, isMotif, MOTIFS, type Motif } from "./motifs";
import { encodePng } from "./png";
import { QUIZ_ART } from "./quiz-art";

const CLUB_DIRS = ["data/clubs", "data/test-clubs"];
/** Slugs drawn by the last run, so sprites of deleted clubs can be cleaned up. */
const MANIFEST = "scripts/sprites/manifest.json";
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export type BuildResult = { quiz: number; clubs: number; removed: string[]; errors: string[] };

type FoundClubs = { clubs: { slug: string; motif: Motif }[]; unreadable: string[]; errors: string[] };

function readClubs(root: string): FoundClubs {
  const found = new Map<string, Motif>();
  const unreadable: string[] = [];
  const errors: string[] = [];
  for (const dir of CLUB_DIRS) {
    if (!existsSync(path.join(root, dir))) continue;
    for (const name of readdirSync(path.join(root, dir)).filter((n) => n.endsWith(".json")).sort()) {
      const file = `${dir}/${name}`;
      let club: { slug?: unknown; sprite_motif?: unknown } | null;
      try {
        club = JSON.parse(readFileSync(path.join(root, file), "utf8"));
      } catch (error) {
        errors.push(`${file}: skipped, not valid JSON (${(error as Error).message})`);
        unreadable.push(name.slice(0, -".json".length));
        continue;
      }
      const slug = club?.slug;
      if (typeof slug !== "string" || !SLUG.test(slug)) {
        errors.push(`${file}: skipped, "slug" is missing or malformed`);
        unreadable.push(name.slice(0, -".json".length));
        continue;
      }
      if (found.has(slug)) errors.push(`${file}: slug "${slug}" is used by more than one file`);
      let motif = club?.sprite_motif;
      if (!isMotif(motif)) {
        errors.push(`${file}: unknown sprite_motif ${JSON.stringify(motif)}, drew "${FALLBACK_MOTIF}" instead. Pick one of: ${MOTIFS.join(", ")}`);
        motif = FALLBACK_MOTIF;
      }
      found.set(slug, motif as Motif);
    }
  }
  return { clubs: [...found].map(([slug, motif]) => ({ slug, motif })), unreadable, errors };
}

function readManifest(file: string): string[] {
  if (!existsSync(file)) return [];
  const data: unknown = JSON.parse(readFileSync(file, "utf8"));
  // Only well-formed slugs: these names are used to delete files
  return Array.isArray(data) ? data.filter((slug): slug is string => typeof slug === "string" && SLUG.test(slug)) : [];
}

/** Leaves unchanged files alone, so a running dev server doesn't reload. */
function write(file: string, content: Buffer | string): void {
  const bytes = Buffer.from(content);
  if (existsSync(file) && readFileSync(file).equals(bytes)) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, bytes);
}

export function buildSprites(root: string): BuildResult {
  const png = (rgba: Uint8Array) => encodePng(SIZE, SIZE, rgba);
  const clubPng = (slug: string) => path.join(root, "public/sprites/clubs", `${slug}.png`);

  for (const [name, draw] of Object.entries(QUIZ_ART)) write(path.join(root, "public/sprites/quiz", `${name}.png`), png(draw().toRgba()));
  write(path.join(root, "src/app/icon.png"), png(ICON_ART.icon().toRgba()));

  const { clubs, unreadable, errors } = readClubs(root);
  const looks = assignLooks(clubs);
  for (const { slug, motif } of clubs) write(clubPng(slug), png(drawClub(motif, looks.get(slug)!)));

  // Clean up after deleted clubs, but keep sprites of files that are merely broken right now
  const manifestFile = path.join(root, MANIFEST);
  const previous = readManifest(manifestFile);
  const current = new Set([...clubs.map(({ slug }) => slug), ...previous.filter((slug) => unreadable.includes(slug))]);
  const removed = previous.filter((slug) => !current.has(slug));
  for (const slug of removed) rmSync(clubPng(slug), { force: true });
  write(manifestFile, JSON.stringify([...current].sort(), null, 2) + "\n");

  return { quiz: Object.keys(QUIZ_ART).length, clubs: clubs.length, removed, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { quiz, clubs, removed, errors } = buildSprites(process.cwd());
  console.log(`Sprites: ${quiz} quiz, ${clubs} clubs, 1 icon.${removed.length ? ` Removed: ${removed.join(", ")}.` : ""}`);
  for (const error of errors) console.error(`✗ ${error}`);
  if (errors.length) process.exitCode = 1;
}
