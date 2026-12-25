import { ClubFacts, TestLabel } from "@/components/club/facts";
import { Sprite } from "@/components/sprite";
import { accentVars, INTEREST_ACCENT } from "@/lib/client/accent";
import { NOT_LISTED, optionLabel } from "@/lib/client/format";
import type { Club, Match } from "@/lib/types";
import { ClubLink } from "./club-link";

type Props = { match: Match; club: Club; responseId: string };

export function MatchSection({ match, club, responseId }: Props) {
  const lead = match.rank === 1 && !match.is_wildcard;
  const place = match.is_wildcard ? "Your wild card" : (["Best match", "Second match", "Third match"][match.rank - 1] ?? "Another match");
  const id = `match-${club.slug}`;

  const intro = (
    <div className={`flex gap-5 ${lead ? "flex-col sm:flex-row sm:items-center sm:gap-10" : "items-start sm:gap-8"}`}>
      <Sprite src={club.sprite_path} scale={lead ? 6 : match.is_wildcard ? 4 : 3} className={lead ? "max-sm:-ml-4" : "max-sm:-ml-2"} />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-accent">
          {place}
          {club.is_test && <TestLabel />}
        </p>
        <h2 id={id} className={`mt-1 font-semibold tracking-tight ${lead ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>
          {club.name}
        </h2>
        <p className={`mt-2 ${lead ? "text-xl leading-snug" : "text-lg leading-snug"}`}>{club.pitch}</p>
        <p className="mt-2 text-ink-2">{club.interests.map((interest) => optionLabel("interests", interest)).join(", ")}</p>
      </div>
    </div>
  );

  return (
    <section aria-labelledby={id} className="accented" style={accentVars(INTEREST_ACCENT[club.interests[0]])}>
      {lead || match.is_wildcard ? (
        <div className={lead ? "bg-tint" : ""}>
          <div className={`page ${lead ? "py-8 sm:py-12" : "pt-10 sm:pt-14"}`}>
            {match.is_wildcard && (
              <p className="mb-8 border-t-4 border-dotted border-accent pt-6 text-lg">
                One more, from outside the interests you picked. It&apos;s here because the goals, feel and hours still suit you.
              </p>
            )}
            {intro}
          </div>
        </div>
      ) : (
        <div className="page">
          <div className="border-t border-line pt-10 sm:pt-14">{intro}</div>
        </div>
      )}

      <div className="page grid gap-x-14 gap-y-8 pb-12 pt-8 grid-cols-1 md:grid-cols-2 sm:pb-16">
        <div>
          <h3 className="text-lg font-semibold">Why it fits</h3>
          <ul className={`mt-2 list-disc space-y-2 pl-5 marker:text-accent ${lead ? "text-lg" : ""}`}>
            {match.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <h3 className="mt-7 text-lg font-semibold">What they do</h3>
          <p className="mt-2 max-w-prose whitespace-pre-line">{club.description}</p>
        </div>
        <div>
          <h3 className="mb-2 text-lg font-semibold">What to expect</h3>
          <ClubFacts club={club} />
          {match.notes.length > 0 && (
            <div className="mt-4 rounded-xl bg-surface px-4 py-3">
              <p className="font-medium">Check first</p>
              <ul className="mt-1 space-y-1 text-[0.9375rem] text-ink-2">
                {match.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}
          <h3 className="mt-7 text-lg font-semibold">How to join</h3>
          <p className={`mt-2 ${club.how_to_join === null ? "text-ink-2" : ""}`}>{club.how_to_join ?? NOT_LISTED}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            {(club.join_url ?? club.website_url) && (
              <ClubLink href={(club.join_url ?? club.website_url)!} slug={club.slug} responseId={responseId} className={`btn ${lead ? "" : "btn-quiet"}`}>
                {club.join_url ? "Open the join page" : "Open the club's site"}
              </ClubLink>
            )}
            <ClubLink href={`/clubs/${club.slug}?from=${responseId}`} slug={club.slug} responseId={responseId} className="link link-row">
              All details and sources
            </ClubLink>
          </div>
        </div>
      </div>
    </section>
  );
}
