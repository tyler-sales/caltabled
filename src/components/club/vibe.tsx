import { optionLabel } from "@/lib/client/format";
import { GATHERINGS, GOALS, ROLES, ROOMS, type Club } from "@/lib/types";

const WORDS = ["Not really", "A little", "Quite a bit", "Very much"];

type Row = [label: string, score: number | null];

/** Our editorial scores. "Can't tell" is its own answer, never a zero. */
export function VibeScores({ club }: { club: Club }) {
  const { goals, vibe } = club;
  const groups: [string, Row[]][] = [
    ["What you'd leave with", GOALS.map((g) => [optionLabel("goals", g), goals[g]])],
    ["The room", ROOMS.map((r) => [optionLabel("room", r), vibe.rooms[r]])],
    ["Getting together", GATHERINGS.map((g) => [optionLabel("gathering", g), vibe.gatherings[g]])],
    ["Good for people who want to", ROLES.map((r) => [optionLabel("role", r), vibe.roles[r]])],
    [
      "How it runs",
      [
        ["Structured, with deadlines", vibe.structure],
        ["Friendly to beginners", vibe.beginner],
      ],
    ],
  ];
  return (
    <div className="grid gap-x-14 gap-y-8 grid-cols-1 sm:grid-cols-2">
      {groups.map(([title, rows]) => (
        <div key={title}>
          <h3 className="font-semibold">{title}</h3>
          <dl className="mt-2">
            {rows.map(([label, score]) => (
              <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 py-1.5">
                <dt className="min-w-0">{label}</dt>
                <dd className="flex flex-none items-center gap-3 text-sm text-ink-2">
                  {score === null ? (
                    "Can't tell"
                  ) : (
                    <>
                      {WORDS[score]}
                      <span aria-hidden="true" className="flex gap-1">
                        {[1, 2, 3].map((step) => (
                          <span key={step} className={`h-2.5 w-5 rounded-sm border border-accent ${step <= score ? "bg-accent" : ""}`} />
                        ))}
                      </span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
