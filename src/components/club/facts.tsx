import { applicationText, hoursText, NOT_LISTED, sizeText } from "@/lib/client/format";
import type { Club } from "@/lib/types";

/** What you'd be signing up for. An unknown is always shown, never left out. */
export function ClubFacts({ club, className = "" }: { club: Club; className?: string }) {
  const facts: [string, string | null][] = [
    ["Time", hoursText(club)],
    ["Size", sizeText(club)],
    ["Application", applicationText(club)],
    ["Deadline", club.deadline],
  ];
  return (
    <dl className={`divide-y divide-line border-y border-line ${className}`}>
      {facts.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-3 py-2.5">
          <dt className="text-ink-2">{label}</dt>
          <dd className={value === null ? "text-ink-2" : ""}>{value ?? NOT_LISTED}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TestLabel() {
  return <span className="inline-block rounded-md border border-dashed border-control px-2 py-0.5 text-sm font-medium text-ink-2">Test data</span>;
}
