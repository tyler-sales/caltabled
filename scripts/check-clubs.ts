/** Validate club files: npm run clubs:check [-- slug ...] */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { clubSchema, type ClubFile } from "../src/lib/types";

const only = new Set(process.argv.slice(2));
const seen = new Map<string, string>();
let errors = 0;
const counts: Record<string, number> = {};
const fail = (file: string, msg: string) => { errors++; console.error(`✗ ${file}: ${msg}`); };

for (const dir of ["data/clubs", "data/test-clubs"]) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
    if (only.size && !only.has(f.replace(".json", ""))) continue;
    const file = path.join(dir, f);
    let raw: unknown;
    try { raw = JSON.parse(readFileSync(file, "utf8")); } catch (e) { fail(file, String(e)); continue; }
    const r = clubSchema.safeParse(raw);
    if (!r.success) { for (const i of r.error.issues) fail(file, `${i.path.join(".")}: ${i.message}`); continue; }
    const c: ClubFile = r.data;
    if (c.slug + ".json" !== f) fail(file, "slug must match the file name");
    const key = c.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seen.has(key)) fail(file, `same name as ${seen.get(key)}`);
    seen.set(key, file);
    if (c.is_test !== (dir === "data/test-clubs")) fail(file, "is_test does not match its folder");
    if (!c.is_test && (!c.source_urls.length || !c.verified_at)) fail(file, "real clubs need a source and a verified date");
    if (c.hours_min !== null && c.hours_max !== null && c.hours_min > c.hours_max) fail(file, "hours_min is above hours_max");
    if (/reddit\.com|berkeleygoggles/i.test(c.source_urls.join(" "))) fail(file, "source not allowed");
    counts[`${dir} ${c.review.status}`] = (counts[`${dir} ${c.review.status}`] ?? 0) + 1;
  }
}
console.log(counts);
if (errors) { console.error(`${errors} problem(s)`); process.exit(1); }
console.log("All club files are valid.");
