import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { CorrectionForm } from "@/components/club/correction-form";
import { ClubFacts, TestLabel } from "@/components/club/facts";
import { VibeScores } from "@/components/club/vibe";
import { Sprite } from "@/components/sprite";
import { accentVars, INTEREST_ACCENT } from "@/lib/client/accent";
import { dateText, NOT_LISTED, optionLabel, urlText } from "@/lib/client/format";
import { getPublishedClub } from "@/server/clubs";

const loadClub = cache(async (slug: string) => {
  await connection();
  return getPublishedClub(slug);
});

export async function generateMetadata({ params }: PageProps<"/clubs/[slug]">): Promise<Metadata> {
  const club = await loadClub((await params).slug);
  return club ? { title: club.name, description: club.pitch } : { title: "Club not found" };
}

const UUID = /^[0-9a-f-]{36}$/i;

export default async function ClubPage({ params, searchParams }: PageProps<"/clubs/[slug]">) {
  const club = await loadClub((await params).slug);
  if (!club) notFound();
  const { from } = await searchParams;
  const resultId = typeof from === "string" && UUID.test(from) ? from : null;

  return (
    <div className="accented" style={accentVars(INTEREST_ACCENT[club.interests[0]])}>
      <div className="bg-tint">
        <div className="page pb-10 pt-3 sm:pb-14">
          <Link href={resultId ? `/results/${resultId}` : "/quiz"} className="link link-row">
            {resultId ? "Back to your matches" : "Take the quiz"}
          </Link>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-10">
            <Sprite src={club.sprite_path} scale={6} className="max-sm:-ml-4" />
            <div className="min-w-0">
              {club.is_test && <TestLabel />}
              <h1 className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">{club.name}</h1>
              <p className="mt-2 text-xl leading-snug">{club.pitch}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="page grid gap-x-14 gap-y-10 py-10 sm:py-14 grid-cols-1 md:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold">What they do</h2>
          <p className="mt-2 max-w-prose whitespace-pre-line">{club.description}</p>
          <h2 className="mt-8 text-xl font-semibold">Interests</h2>
          <p className="mt-2">{club.interests.map((i) => optionLabel("interests", i)).join(", ")}</p>
          <h2 className="mt-8 text-xl font-semibold">A normal week</h2>
          <ul className="mt-2 list-disc pl-5 marker:text-accent">
            {club.formats.map((f) => (
              <li key={f}>{optionLabel("formats", f)}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-semibold">What to expect</h2>
          <ClubFacts club={club} />
          <h2 className="mt-8 text-xl font-semibold">How to join</h2>
          <p className={`mt-2 ${club.how_to_join === null ? "text-ink-2" : ""}`}>{club.how_to_join ?? NOT_LISTED}</p>
          <ul className="mt-2">
            {(
              [
                ["Join page", club.join_url],
                ["Club site", club.website_url],
              ] as const
            ).map(([label, url]) => (
              <li key={label} className="flex flex-wrap items-center gap-x-3">
                <span className="text-ink-2">{label}</span>
                {url ? <OutLink url={url} /> : <span className="inline-flex min-h-11 items-center text-ink-2">{NOT_LISTED}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-labelledby="vibe" className="page">
        <div className="border-t border-line py-10 sm:py-14">
          <h2 id="vibe" className="text-2xl font-semibold tracking-tight">
            What it feels like
          </h2>
          <p className="mb-7 mt-1 text-ink-2">{club.is_test ? "Made-up scores for a made-up club." : "Vibe scores are our read of the club's public pages."}</p>
          <VibeScores club={club} />
        </div>
      </section>

      <div className="bg-surface">
        <div className="page grid gap-10 py-10 sm:py-14 grid-cols-1 md:grid-cols-2 md:gap-14">
          <section aria-labelledby="sources">
            <h2 id="sources" className="text-xl font-semibold">
              Where this comes from
            </h2>
            {club.source_urls.length === 0 ? (
              <p className="mt-2 text-ink-2">{club.is_test ? "Nowhere. This club is test data, so it has no sources." : "No sources listed."}</p>
            ) : (
              <ul className="mt-2">
                {club.source_urls.map((url) => (
                  <li key={url}>
                    <OutLink url={url} />
                  </li>
                ))}
              </ul>
            )}
            {!club.is_test && (
              <p className="mt-2 text-ink-2">
                {club.verified_at ? `We last read these on ${dateText(club.verified_at)}. Clubs change every semester, so check with them first.` : "We haven't recorded when these were read."}
              </p>
            )}
          </section>
          <section aria-labelledby="report">
            <h2 id="report" className="text-xl font-semibold">
              Report a correction
            </h2>
            <CorrectionForm slug={club.slug} />
          </section>
        </div>
      </div>
    </div>
  );
}

function OutLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="link link-row min-w-0 [overflow-wrap:anywhere]">
      {urlText(url)}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
