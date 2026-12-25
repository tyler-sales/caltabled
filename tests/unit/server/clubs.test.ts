import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clubSchema } from "@/lib/types";
import { getPublishedClub, listClubFacets, listPublishedClubs, listReviewQueue, MissingSourceError, setReviewStatus } from "@/server/clubs";
import { clubsDir, removeClub, resync, review, writeClub } from "./helpers";

const live = async () => { await resync(); return (await listPublishedClubs()).map((c) => c.slug); };
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  delete process.env.BT_TEST_CLUBS;
  for (const f of readdirSync(clubsDir)) removeClub(f.replace(".json", ""));
  vi.restoreAllMocks();
});

describe("club sync", () => {
  it("ships five valid test clubs", () => {
    const files = readdirSync("data/test-clubs").filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(5);
    for (const f of files) {
      const club = clubSchema.parse(JSON.parse(readFileSync(path.join("data/test-clubs", f), "utf8")));
      expect(club).toMatchObject({ slug: f.replace(".json", ""), is_test: true, source_urls: [], verified_at: null });
      expect(club.name).toMatch(/^Test Club: /);
    }
  });

  it("publishes real clubs only when approved and sourced", async () => {
    writeClub("good");
    writeClub("waiting", { review: review("pending") });
    writeClub("no", { review: review("rejected") });
    writeClub("unsourced", { source_urls: [] });
    writeClub("undated", { verified_at: null });
    expect((await live()).filter((s) => !s.startsWith("test-"))).toEqual(["good"]);
  });

  it("hides test clubs once four real clubs are approved", async () => {
    for (const s of ["a", "b", "c"]) writeClub(s);
    writeClub("d", { review: review("pending") });
    expect((await live()).filter((s) => s.startsWith("test-"))).toHaveLength(5);
    writeClub("d");
    expect(await live()).toEqual(["a", "b", "c", "d"]);
    process.env.BT_TEST_CLUBS = "1";
    expect(await live()).toHaveLength(9);
    removeClub("a");
    process.env.BT_TEST_CLUBS = "0";
    expect(await live()).toEqual(["b", "c", "d"]);
  });

  it("notices edits and removals without being told", async () => {
    writeClub("one");
    await resync();
    expect(await getPublishedClub("one")).not.toBeNull();
    writeClub("one", { name: "A new name" });
    const later = Date.now() + 2000;
    vi.spyOn(Date, "now").mockReturnValue(later);
    expect((await getPublishedClub("one"))?.name).toBe("A new name");
    removeClub("one");
    vi.spyOn(Date, "now").mockReturnValue(later + 2000);
    expect(await getPublishedClub("one")).toBeNull();
  });

  it("skips broken files with a message", async () => {
    writeClub("good");
    writeFileSync(path.join(clubsDir, "broken.json"), "{ nope");
    writeFileSync(path.join(clubsDir, "partial.json"), "{}");
    writeClub("sneaky", { is_test: true });
    expect((await live()).filter((s) => !s.startsWith("test-"))).toEqual(["good"]);
    const messages = vi.mocked(console.error).mock.calls.flat().join("\n");
    for (const f of ["broken.json", "partial.json", "sneaky.json"]) expect(messages).toContain(f);
  });

  it("returns plain dates and numbers", async () => {
    writeClub("typed", { hours_min: 2.5, hours_max: 4 });
    await resync();
    expect(await getPublishedClub("typed")).toMatchObject({
      hours_min: 2.5, hours_max: 4, verified_at: "2026-12-01", published: true, sprite_path: "/sprites/clubs/typed.png", interests: ["software", "product"],
    });
    expect(Object.keys((await listClubFacets())[0]).sort()).toEqual(["hours_min", "interests", "requires_application", "size_band", "slug"]);
  });
});

describe("review", () => {
  it("saves the decision to the file and publishes", async () => {
    writeClub("new-club", { review: { ...review("pending"), notes: "keep me" } });
    await resync();
    expect(await getPublishedClub("new-club")).toBeNull();
    expect((await setReviewStatus("new-club", "approved"))?.review.reviewed_at).toMatch(/^\d{4}-/);
    expect(await getPublishedClub("new-club")).not.toBeNull();
    const saved = clubSchema.parse(JSON.parse(readFileSync(path.join(clubsDir, "new-club.json"), "utf8")));
    expect(saved.review).toMatchObject({ status: "approved", notes: "keep me" });
    expect(readdirSync(clubsDir)).toEqual(["new-club.json"]);
    await setReviewStatus("new-club", "pending");
    expect(await getPublishedClub("new-club")).toBeNull();
    expect((await listReviewQueue()).map((c) => c.slug)).toEqual(["new-club"]);
  });

  it("refuses unknown clubs, path tricks and unsourced approvals", async () => {
    for (const slug of ["missing", "../test-clubs/test-toaster-robotics", "..", "a/b", ""]) expect(await setReviewStatus(slug, "approved")).toBeNull();
    writeClub("unsourced", { source_urls: [], review: review("pending") });
    await expect(setReviewStatus("unsourced", "approved")).rejects.toThrow(MissingSourceError);
  });
});
