import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { QUIZ } from "@/config/quiz";
import { buildSprites } from "../../../scripts/sprites/build";
import { SIZE } from "../../../scripts/sprites/canvas";
import { assignLooks, drawClub, lookForSlug } from "../../../scripts/sprites/clubs";
import { ICON_ART } from "../../../scripts/sprites/icon-art";
import { MOTIF_ART } from "../../../scripts/sprites/motif-art";
import { MOTIFS } from "../../../scripts/sprites/motifs";
import { decodePng, encodePng } from "../../../scripts/sprites/png";
import { QUIZ_ART } from "../../../scripts/sprites/quiz-art";

const key = (rgba: Uint8Array) => Buffer.from(rgba).toString("base64");

function expectCleanSprite(rgba: Uint8Array) {
  expect(rgba).toHaveLength(SIZE * SIZE * 4);
  let opaque = 0;
  let onEdge = 0;
  const alphas = new Set<number>();
  for (let i = 0; i < SIZE * SIZE; i++) {
    const alpha = rgba[i * 4 + 3];
    alphas.add(alpha);
    if (!alpha) continue;
    opaque++;
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    if (x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1) onEdge++;
  }
  expect([...alphas].sort((a, b) => a - b)).toEqual([0, 255]);
  expect(opaque).toBeGreaterThan(250);
  expect(onEdge).toBe(0); // a 1 px margin all around
}

describe("drawings", () => {
  it("covers every quiz question", () => {
    expect(Object.keys(QUIZ_ART).sort()).toEqual([...new Set(QUIZ.map((q) => q.sprite))].sort());
  });

  it("covers every motif", () => {
    expect(Object.keys(MOTIF_ART).sort()).toEqual([...MOTIFS].sort());
  });

  it.each(Object.entries({ ...ICON_ART, ...QUIZ_ART }))("%s is a clean sprite", (_, draw) => expectCleanSprite(draw().toRgba()));
  it.each(Object.entries(MOTIF_ART))("motif %s is a clean sprite", (_, draw) => expectCleanSprite(draw().toRgba()));

  it("has no two identical motifs", () => {
    expect(new Set(MOTIFS.map((motif) => key(MOTIF_ART[motif]().toRgba()))).size).toBe(MOTIFS.length);
  });
});

describe("club looks", () => {
  it("never uses the accent as the detail color", () => {
    for (let i = 0; i < 200; i++) {
      const look = lookForSlug(`club-${i}`);
      expect(look.detail).not.toBe(look.accent);
    }
  });

  it.each(MOTIFS)("keeps 20 clubs with the motif %s apart", (motif) => {
    const clubs = Array.from({ length: 20 }, (_, i) => ({ slug: `club-${i}`, motif }));
    const looks = assignLooks(clubs);
    const sprites = clubs.map(({ slug }) => drawClub(motif, looks.get(slug)!));
    sprites.forEach(expectCleanSprite);
    expect(new Set(sprites.map(key)).size).toBe(20);
  });

  it("does not depend on the order of the clubs", () => {
    const clubs = Array.from({ length: 12 }, (_, i) => ({ slug: `club-${i}`, motif: "robot" as const }));
    expect([...assignLooks(clubs)].sort()).toEqual([...assignLooks([...clubs].reverse())].sort());
  });
});

describe("png", () => {
  it("round-trips pixels", () => {
    const rgba = QUIZ_ART.campanile().toRgba();
    expect(decodePng(encodePng(SIZE, SIZE, rgba))).toEqual({ width: SIZE, height: SIZE, rgba });
  });
});

describe("build", () => {
  let root: string;
  const clubFile = (slug: string) => path.join(root, "data/clubs", `${slug}.json`);
  const sprite = (slug: string) => path.join(root, "public/sprites/clubs", `${slug}.png`);
  const addClub = (slug: string, sprite_motif: string) => writeFileSync(clubFile(slug), JSON.stringify({ slug, sprite_motif }));
  const snapshot = () =>
    Object.fromEntries(
      readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((file) => file.endsWith(".png"))
        .sort()
        .map((file) => [file, readFileSync(path.join(root, file)).toString("base64")]),
    );

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "sprites-"));
    mkdirSync(path.join(root, "data/clubs"), { recursive: true });
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("writes 32x32 PNGs for the quiz, the clubs and the icon", () => {
    addClub("test-robots", "robot");
    expect(buildSprites(root).errors).toEqual([]);
    const files = [...Object.keys(QUIZ_ART).map((name) => path.join(root, "public/sprites/quiz", `${name}.png`)), sprite("test-robots"), path.join(root, "src/app/icon.png")];
    for (const file of files) {
      const { width, height, rgba } = decodePng(readFileSync(file));
      expect([width, height]).toEqual([SIZE, SIZE]);
      expectCleanSprite(rgba);
    }
  });

  it("is deterministic", () => {
    addClub("one", "brain");
    addClub("two", "brain");
    buildSprites(root);
    const first = snapshot();
    rmSync(path.join(root, "public"), { recursive: true });
    buildSprites(root);
    expect(snapshot()).toEqual(first);
  });

  it("names the file and falls back when a motif is unknown", () => {
    addClub("odd-club", "dragon");
    const { errors } = buildSprites(root);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("data/clubs/odd-club.json");
    expect(errors[0]).toContain("dragon");
    expect(existsSync(sprite("odd-club"))).toBe(true);
  });

  it("removes only stale sprites it made itself", () => {
    addClub("gone", "car");
    addClub("broken", "car");
    addClub("stays", "car");
    buildSprites(root);
    writeFileSync(sprite("hand-made"), "not ours");
    rmSync(clubFile("gone"));
    writeFileSync(clubFile("broken"), "{ half a file");
    const { removed, errors } = buildSprites(root);
    expect(removed).toEqual(["gone"]);
    expect(errors[0]).toContain("data/clubs/broken.json");
    expect(["gone", "broken", "stays", "hand-made"].map((slug) => existsSync(sprite(slug)))).toEqual([false, true, true, true]);
  });
});
