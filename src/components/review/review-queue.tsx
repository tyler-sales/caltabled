"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { errorText, send } from "@/lib/client/api";
import { applicationText, dateText, hoursText, NOT_LISTED, optionLabel, sizeText } from "@/lib/client/format";
import type { ClubFile } from "@/lib/types";

type Status = ClubFile["review"]["status"];
const FILTERS = ["pending", "approved", "rejected", "all"] as const;
type Filter = (typeof FILTERS)[number];
const NAMES: Record<Filter, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected", all: "All" };

export function ReviewQueue({ initial }: { initial: ClubFile[] }) {
  const [clubs, setClubs] = useState(initial);
  const [filter, setFilter] = useState<Filter>("pending");
  // Clubs decided under this filter stay put until it changes, so the page doesn't jump mid-review.
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [said, setSaid] = useState("");

  const count = (f: Filter) => (f === "all" ? clubs.length : clubs.filter((c) => c.review.status === f).length);
  const shown = clubs.filter((c) => filter === "all" || c.review.status === filter || kept.has(c.slug));

  function onDecided(club: ClubFile) {
    setClubs((all) => all.map((c) => (c.slug === club.slug ? club : c)));
    setKept((slugs) => new Set(slugs).add(club.slug));
    setSaid(`${club.name} is now ${club.review.status}.`);
  }

  return (
    <div className="page pb-16 pt-10 sm:pt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Review clubs</h1>
        <Link href="/stats" className="link link-row">
          See stats
        </Link>
      </div>
      <p className="mt-2 max-w-prose text-ink-2">Only clubs you approve show up on the site. Check each fact against its sources first. Each decision is written to the club&apos;s file right away.</p>

      <fieldset className="mt-6">
        <legend className="sr-only">Filter by status</legend>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <label
              key={f}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${
                f === filter ? "border-brand bg-brand text-on-brand" : "border-control"
              }`}
            >
              <input
                type="radio"
                name="status"
                checked={f === filter}
                onChange={() => {
                  setFilter(f);
                  setKept(new Set());
                }}
                className="sr-only"
              />
              {NAMES[f]} <span className="tabular-nums">{count(f)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="status" className="sr-only">
        {said}
      </p>

      {shown.length === 0 ? (
        <p className="mt-8">
          {clubs.length === 0 ? "There are no club drafts yet. Files added to data/clubs show up here." : `No clubs are ${filter === "all" ? "here" : filter}.`}
        </p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-t border-line">
          {shown.map((club) => (
            <li key={club.slug}>
              <Draft club={club} onDecided={onDecided} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Draft({ club, onDecided }: { club: ClubFile; onDecided: (club: ClubFile) => void }) {
  const id = useId();
  const [busy, setBusy] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { status, notes, reviewed_at } = club.review;

  async function decide(next: Status) {
    if (busy || next === status) return;
    setBusy(next);
    setError(null);
    try {
      onDecided(await send<ClubFile>("POST", `/api/admin/clubs/${club.slug}`, { status: next }));
      // The pressed button goes away. Focus lands here, not on another Approve that a second press could trigger.
      heading.current?.focus({ preventScroll: true });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  const list = (question: "interests" | "formats", values: string[]) => values.map((v) => optionLabel(question, v)).join(", ");
  const facts: [string, React.ReactNode][] = [
    ["Interests", list("interests", club.interests)],
    ["Formats", list("formats", club.formats)],
    ["Size", sizeText(club)],
    ["Hours", hoursText(club)],
    ["Application", applicationText(club)],
    ["Deadline", club.deadline],
    ["How to join", club.how_to_join],
    ["Join page", club.join_url && <Out url={club.join_url} />],
    ["Club site", club.website_url && <Out url={club.website_url} />],
    ["Sprite", club.sprite_motif],
  ];
  const { goals, vibe } = club;
  const scores: [string, [string, number | null][]][] = [
    ["Goals", Object.entries(goals)],
    ["Gatherings", Object.entries(vibe.gatherings)],
    ["Rooms", Object.entries(vibe.rooms)],
    ["Roles", Object.entries(vibe.roles)],
    ["Other", [["structure", vibe.structure], ["beginner", vibe.beginner]]],
  ];

  const decision = (to: Status, label: string, busyLabel: string, style: string) =>
    status !== to && (
      // aria-disabled keeps focus on the button while the file is written.
      <button type="button" onClick={() => decide(to)} aria-disabled={busy !== null} aria-describedby={`${id}-name`} className={`btn ${style}`}>
        {busy === to ? busyLabel : label}
      </button>
    );

  return (
    <article aria-labelledby={`${id}-name`} className="py-8">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 ref={heading} tabIndex={-1} id={`${id}-name`} className="text-2xl font-semibold tracking-tight">
          {club.name}
        </h2>
        <p className={status === "approved" ? "font-medium text-brand" : status === "rejected" ? "font-medium text-danger" : "font-medium text-ink-2"}>
          {NAMES[status]}
          {reviewed_at && ` on ${dateText(reviewed_at)}`}
        </p>
        <p className="min-w-0 text-sm text-ink-2">data/clubs/{club.slug}.json</p>
      </div>

      <div className="mt-4 grid gap-x-12 gap-y-6 text-[0.9375rem] grid-cols-1 md:grid-cols-2">
        <div>
          <p className="font-medium">{club.pitch}</p>
          <p className="mt-2 whitespace-pre-line">{club.description}</p>
          <h3 className="mt-5 font-semibold">Drafter&apos;s notes</h3>
          <p className="mt-1 whitespace-pre-line rounded-xl bg-surface px-4 py-3">{notes || "None."}</p>
          <h3 className="mt-5 font-semibold">Sources{club.verified_at && `, read ${dateText(club.verified_at)}`}</h3>
          {club.source_urls.length === 0 ? (
            <p className="mt-1 text-danger">No sources, so this club can&apos;t be approved.</p>
          ) : (
            <ul className="mt-1">
              {club.source_urls.map((url) => (
                <li key={url}>
                  <Out url={url} />
                </li>
              ))}
            </ul>
          )}
          {!club.verified_at && <p className="mt-1 text-danger">No verified date, so this club can&apos;t be approved.</p>}
        </div>
        <div>
          <dl className="divide-y divide-line border-y border-line">
            {facts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-3 py-1.5">
                <dt className="text-ink-2">{label}</dt>
                <dd className={value === null ? "italic text-ink-2" : ""}>{value ?? NOT_LISTED}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-5 font-semibold">Our scores, 0 to 3</h3>
          <dl className="mt-1">
            {scores.map(([label, rows]) => (
              <div key={label} className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-3 py-1">
                <dt className="text-ink-2">{label}</dt>
                <dd className="flex flex-wrap gap-x-4">
                  {rows.map(([name, score]) => (
                    <span key={name} className="min-w-0 [overflow-wrap:anywhere]">
                      {name.replaceAll("_", " ")} {score === null ? <span className="italic text-ink-2">no evidence</span> : <strong className="tabular-nums">{score}</strong>}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {decision("approved", "Approve", "Approving", "")}
        {decision("rejected", "Reject", "Rejecting", "btn-danger")}
        {decision("pending", "Back to pending", "Moving", "btn-quiet")}
        {error && (
          <p role="alert" className="font-medium text-danger">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}

function Out({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="link link-row [overflow-wrap:anywhere]">
      {url}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
