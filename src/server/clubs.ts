import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { clubSchema, type Club, type ClubFacets, type ClubFile } from "@/lib/types";
import { asAnon, asService, fromRoot, requestTimeOnly, serverState } from "./db";

const realDir = () => fromRoot(process.env.BT_CLUBS_DIR || "data/clubs");
const testDir = () => fromRoot(process.env.BT_TEST_CLUBS_DIR || "data/test-clubs");
const CHECK_EVERY_MS = 1000;
const MIN_REAL_CLUBS = 4; // three matches and a wild card

const jsonFiles = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : []);

/** Valid club files in a folder. A bad file is reported and skipped, never fatal. */
function readClubs(dir: string, isTest: boolean): ClubFile[] {
  const clubs: ClubFile[] = [];
  for (const name of jsonFiles(dir)) {
    const skip = (why: string) => console.error(`[clubs] Skipped ${path.join(dir, name)}: ${why}`);
    try {
      const parsed = clubSchema.safeParse(JSON.parse(readFileSync(path.join(dir, name), "utf8")));
      if (!parsed.success) skip(parsed.error.issues.map((i) => `${i.path.join(".") || "file"}: ${i.message}`).join("; "));
      else if (`${parsed.data.slug}.json` !== name) skip("slug must match the file name");
      else if (parsed.data.is_test !== isTest) skip("is_test does not match its folder");
      else clubs.push(parsed.data);
    } catch (e) {
      skip(e instanceof Error ? e.message : String(e));
    }
  }
  return clubs;
}

const hasSource = (c: ClubFile) => c.source_urls.length > 0 && c.verified_at !== null;

/** What the folders look like right now. Changes when any file is added, removed or edited. */
function fingerprint(): string {
  const parts = [`test=${process.env.BT_TEST_CLUBS ?? ""}`];
  for (const dir of [realDir(), testDir()]) {
    for (const name of jsonFiles(dir)) {
      const s = statSync(path.join(dir, name), { throwIfNoEntry: false });
      if (s) parts.push(`${dir}/${name}:${s.mtimeMs}:${s.size}`);
    }
  }
  return parts.join("\n");
}

const COLUMNS = [
  "slug", "name", "pitch", "description", "interests", "formats", "goals", "vibe", "size_band", "size_note", "hours_min", "hours_max",
  "requires_application", "deadline", "how_to_join", "join_url", "website_url", "sprite_motif", "source_urls", "verified_at", "is_test",
] as const satisfies readonly (keyof ClubFile)[];
const FIELDS = [...COLUMNS, "sprite_path", "published"];
const UPSERT = `insert into clubs (${FIELDS.join(", ")}) values (${FIELDS.map((_, i) => `$${i + 1}`).join(", ")})
  on conflict (slug) do update set ${FIELDS.slice(1).map((f) => `${f} = excluded.${f}`).join(", ")}`;

async function writeToDb() {
  const real = readClubs(realDir(), false);
  const realSlugs = new Set(real.map((c) => c.slug));
  const test = readClubs(testDir(), true).filter((c) => !realSlugs.has(c.slug));

  const isLive = (c: ClubFile) => c.review.status === "approved" && hasSource(c);
  // Test clubs only fill in until there are enough approved real clubs for a full result.
  // BT_TEST_CLUBS=1 always shows them, BT_TEST_CLUBS=0 never does.
  const flag = process.env.BT_TEST_CLUBS;
  const showTest = flag === "1" || (flag !== "0" && real.filter(isLive).length < MIN_REAL_CLUBS);
  const all = [
    ...real.map((c) => ({ club: c, published: isLive(c) })),
    ...test.map((c) => ({ club: c, published: showTest && c.review.status === "approved" })),
  ];

  await asService(async (tx) => {
    for (const { club, published } of all) {
      await tx.query(UPSERT, [...COLUMNS.map((k) => club[k]), `/sprites/clubs/${club.slug}.png`, published]);
    }
    // Rows are kept when a file vanishes, so old results still resolve, but nobody can see them.
    await tx.query("update clubs set published = false where published and not (slug = any($1::text[]))", [all.map((a) => a.club.slug)]);
  });
}

/** Bring the database in line with the JSON files, if they changed. Cheap to call on every request. */
export async function syncClubs(force = false): Promise<void> {
  await requestTimeOnly();
  const sync = serverState().sync;
  if (force) {
    await sync.running?.catch(() => {}); // it may have read the files before our change
    sync.checkedAt = 0;
  }
  if (sync.running) return sync.running;
  if (sync.fingerprint !== null && Date.now() - sync.checkedAt < CHECK_EVERY_MS) return;
  sync.running = (async () => {
    sync.checkedAt = Date.now();
    const now = fingerprint();
    if (now === sync.fingerprint) return;
    try {
      await writeToDb();
      sync.fingerprint = now;
    } catch (e) {
      if (sync.fingerprint === null) throw e;
      console.error("[clubs] Sync failed, still serving the last good version:", e instanceof Error ? e.message : e);
    }
  })().finally(() => { sync.running = null; });
  return sync.running;
}

const SELECT = `select id, ${COLUMNS.map((c) => (c === "verified_at" ? "verified_at::text" : c.startsWith("hours_") ? `${c}::float8` : c)).join(", ")}, sprite_path, published from clubs`;

/** Published clubs, by name. */
export async function listPublishedClubs(): Promise<Club[]> {
  await syncClubs();
  return asAnon(async (tx) => (await tx.query<Club>(`${SELECT} order by name`)).rows);
}

export async function getPublishedClub(slug: string): Promise<Club | null> {
  if (!clubSchema.shape.slug.safeParse(slug).success) return null;
  await syncClubs();
  return asAnon(async (tx) => (await tx.query<Club>(`${SELECT} where slug = $1`, [slug])).rows[0] ?? null);
}

export async function listClubFacets(): Promise<ClubFacets[]> {
  return (await listPublishedClubs()).map(({ slug, interests, size_band, hours_min, requires_application }) => ({
    slug, interests, size_band, hours_min, requires_application,
  }));
}

/** Every valid real club file, for the owner's review page: waiting ones first. */
export async function listReviewQueue(): Promise<ClubFile[]> {
  await requestTimeOnly();
  const order = { pending: 0, approved: 1, rejected: 2 };
  return readClubs(realDir(), false).sort((a, b) => order[a.review.status] - order[b.review.status] || a.name.localeCompare(b.name));
}

export class MissingSourceError extends Error {}

/** Record the owner's decision in the club's JSON file. Null if there is no such (valid) club. */
export async function setReviewStatus(slug: string, status: ClubFile["review"]["status"]): Promise<ClubFile | null> {
  if (!clubSchema.shape.slug.safeParse(slug).success) return null; // also rules out path tricks
  const file = path.join(realDir(), `${slug}.json`);
  if (!existsSync(file)) return null;
  let raw: unknown;
  try { raw = JSON.parse(readFileSync(file, "utf8")); } catch { return null; }
  const parsed = clubSchema.safeParse(raw);
  if (!parsed.success || parsed.data.slug !== slug || parsed.data.is_test) return null;
  if (status === "approved" && !hasSource(parsed.data)) throw new MissingSourceError();

  const club: ClubFile = {
    ...parsed.data,
    review: { ...parsed.data.review, status, reviewed_at: status === "pending" ? null : new Date().toISOString() },
  };
  const temp = `${file}.${process.pid}.tmp`;
  try {
    writeFileSync(temp, `${JSON.stringify(club, null, 2)}\n`);
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
  await syncClubs(true);
  return club;
}
