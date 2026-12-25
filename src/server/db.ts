import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { connection } from "next/server";

/** One object on globalThis, so dev hot reloads and separate route bundles share it. */
type State = {
  db: Promise<PGlite> | null;
  lockFile: string | null;
  sync: { fingerprint: string | null; checkedAt: number; running: Promise<void> | null };
};
const newState = (): State => ({ db: null, lockFile: null, sync: { fingerprint: null, checkedAt: 0, running: null } });
const store = globalThis as typeof globalThis & { __btServer?: State };
export const serverState = (): State => (store.__btServer ??= newState());

export const fromRoot = (...parts: string[]) => path.resolve(/* turbopackIgnore: true */ process.cwd(), ...parts);

/** `next build` must never open the database: during a build this marks the page as dynamic instead. */
export async function requestTimeOnly() {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    await connection();
    throw new Error("The database is not available during a build");
  }
}

async function migrate(db: PGlite) {
  await db.exec(`
    do $$ begin
      if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
      if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
    end $$;
    create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now());
  `);
  const { rows } = await db.query<{ name: string }>("select name from schema_migrations");
  const done = new Set(rows.map((r) => r.name));
  const dir = fromRoot("db/migrations");
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    await db.transaction(async (tx) => {
      await tx.exec(readFileSync(path.join(dir, name), "utf8"));
      await tx.query("insert into schema_migrations (name) values ($1)", [name]);
    });
  }
}

/** PGlite allows one process per folder; a second one hangs. Say so instead. */
function lock(dir: string): string {
  const file = `${dir}.lock`;
  let pid = 0;
  try { pid = Number(readFileSync(file, "utf8")); } catch { /* no lock yet */ }
  if (pid && pid !== process.pid) {
    let alive = true;
    try { process.kill(pid, 0); } catch (e) { alive = (e as NodeJS.ErrnoException).code === "EPERM"; }
    if (alive) throw new Error(`The database in ${dir} is in use by process ${pid}. Stop it first, or delete ${file} if that process is something else.`);
  }
  writeFileSync(file, String(process.pid));
  return file;
}

/** Open and migrate a database. Pass "memory://" for a throwaway one. */
export async function openDb(dataDir: string): Promise<PGlite> {
  const db = await PGlite.create(dataDir);
  await migrate(db);
  return db;
}

export async function getDb(): Promise<PGlite> {
  await requestTimeOnly();
  const state = serverState();
  // Cache the promise, not the database, so concurrent first calls share one open.
  state.db ??= (async () => {
    const configured = process.env.BT_DATA_DIR || ".data/pglite";
    if (configured.startsWith("memory://")) return openDb(configured);
    const dir = fromRoot(configured);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    state.lockFile = lock(dir);
    return openDb(dir);
  })().catch((e) => {
    state.db = null; // let the next request try again
    throw e;
  });
  return state.db;
}

/** For tests: close and forget everything, so the next call starts fresh. */
export async function closeDb() {
  const { db, lockFile } = serverState();
  store.__btServer = newState();
  await (await db?.catch(() => null))?.close();
  if (lockFile) rmSync(lockFile, { force: true });
}

async function as<T>(role: "anon" | "service_role", fn: (tx: Transaction) => Promise<T>): Promise<T> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`);
    return fn(tx);
  });
}
/** Trusted server code: bypasses row-level security. Never nest these calls: PGlite has one connection. */
export const asService = <T>(fn: (tx: Transaction) => Promise<T>) => as("service_role", fn);
/** Public reads: row-level security applies, so only published clubs are visible. */
export const asAnon = <T>(fn: (tx: Transaction) => Promise<T>) => as("anon", fn);
