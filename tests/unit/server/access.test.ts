import { describe, expect, it } from "vitest";
import { listPublishedClubs } from "@/server/clubs";
import { asAnon, asService } from "@/server/db";
import { removeClub, resync, review, writeClub } from "./helpers";

const TABLES = ["clubs", "profiles", "responses", "recommendations", "events", "login_tokens", "sessions", "corrections", "schema_migrations"];

describe("database access", () => {
  it("covers every table", async () => {
    const { rows } = await asService((tx) => tx.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public'"));
    expect(rows.map((r) => r.tablename).sort()).toEqual([...TABLES].sort());
  });

  it("lets anon read published clubs only", async () => {
    writeClub("waiting", { review: review("pending") });
    await resync();
    const seen = await asAnon((tx) => tx.query<{ slug: string; published: boolean }>("select slug, published from clubs"));
    expect(seen.rows.length).toBeGreaterThan(0);
    expect(seen.rows.every((r) => r.published)).toBe(true);
    const all = await asService((tx) => tx.query("select 1 from clubs where slug = 'waiting' and not published"));
    expect(all.rows).toHaveLength(1);
    removeClub("waiting");
  });

  it.each(TABLES)("denies anon writes to %s", async (table) => {
    await resync();
    const column = (await asService((tx) => tx.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 limit 1", [table]))).rows[0].column_name;
    for (const sql of [`insert into ${table} default values`, `update ${table} set ${column} = default`, `delete from ${table}`, `truncate ${table}`]) {
      await expect(asAnon((tx) => tx.query(sql)), sql).rejects.toThrow(/permission denied/);
    }
  });

  it.each(TABLES.filter((t) => t !== "clubs"))("denies anon reads of %s", async (table) => {
    await expect(asAnon((tx) => tx.query(`select * from ${table}`))).rejects.toThrow(/permission denied/);
  });

  it("goes back to the normal role after each transaction", async () => {
    await expect(asAnon((tx) => tx.query("select * from profiles"))).rejects.toThrow();
    expect((await asService((tx) => tx.query<{ current_user: string }>("select current_user"))).rows[0].current_user).toBe("service_role");
  });

  it("refuses to publish a real club without a source and a date", async () => {
    await listPublishedClubs();
    const publish = (set: string) => asService((tx) => tx.query(`update clubs set is_test = false, published = true, ${set} where slug = 'test-toaster-robotics'`));
    await expect(publish("source_urls = '{}', verified_at = null")).rejects.toThrow(/published_needs_source/);
    await expect(publish("source_urls = '{https://example.org}', verified_at = null")).rejects.toThrow(/published_needs_source/);
    await expect(publish("source_urls = '{}', verified_at = '2026-12-01'")).rejects.toThrow(/published_needs_source/);
  });
});
