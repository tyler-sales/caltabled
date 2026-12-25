import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { QUIZ } from "@/config/quiz";
import { dateText, plural } from "@/lib/client/format";
import { isLocalAdmin } from "@/server/admin";
import { getStats, listCorrections } from "@/server/stats";

export const metadata: Metadata = { title: "Stats", robots: { index: false } };

const percent = (part: number, whole: number) => (whole === 0 ? null : Math.round((part / whole) * 100));

export default async function StatsPage() {
  await connection();
  if (!isLocalAdmin()) notFound();
  const [stats, corrections] = await Promise.all([getStats(), listCorrections()]);
  const { quiz_start, quiz_finish, finishers_with_click } = stats;
  const most = Math.max(quiz_start, ...stats.questions.map((q) => q.reached), 1);
  const empty = quiz_start === 0 && stats.questions.every((q) => q.reached === 0);
  const finished = percent(quiz_finish, quiz_start);

  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Stats</h1>
        <Link href="/review" className="link link-row">
          Review clubs
        </Link>
      </div>

      {empty ? (
        <p className="mt-4">
          Nobody has started the quiz yet.{" "}
          <Link href="/quiz" className="link">
            Take it once
          </Link>{" "}
          and the numbers show up here.
        </p>
      ) : (
        <>
          <section aria-labelledby="success" className="mt-8">
            <h2 id="success" className="text-lg font-semibold">
              Finishers who opened a club
            </h2>
            <p className="mt-1 text-6xl font-semibold tracking-tight">{stats.click_share === null ? "None yet" : `${Math.round(stats.click_share * 100)}%`}</p>
            <p className="mt-2 text-ink-2">
              {stats.click_share === null
                ? "This fills in once someone finishes the quiz."
                : `${finishers_with_click} of ${plural(quiz_finish, "finished quiz", "finished quizzes")} led to at least one club link. This is the number to watch.`}
            </p>
          </section>

          <section aria-labelledby="funnel" className="mt-12">
            <h2 id="funnel" className="text-xl font-semibold">
              From start to click
            </h2>
            <dl className="mt-3 divide-y divide-line border-y border-line">
              {(
                [
                  ["Started the quiz", quiz_start, null],
                  ["Finished it", quiz_finish, finished === null ? null : `${finished}% of starts`],
                  ["Club links opened", stats.club_click, "all clicks, so one person can count more than once"],
                ] as const
              ).map(([label, value, note]) => (
                <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-3">
                  <dt>
                    {label}
                    {note && <span className="block text-sm text-ink-2">{note}</span>}
                  </dt>
                  <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="reach" className="mt-12">
            <h2 id="reach" className="text-xl font-semibold">
              How far people get
            </h2>
            <p className="mt-1 text-ink-2">Attempts that reached each question.</p>
            <table className="mt-4 w-full text-left">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Question</th>
                  <th scope="col">Attempts</th>
                </tr>
              </thead>
              <tbody>
                {stats.questions.map(({ question_id, reached }, i) => (
                  <tr key={question_id}>
                    <th scope="row" className="py-1.5 pr-4 font-normal">
                      <span className="block text-[0.9375rem]">
                        {i + 1}. {QUIZ[i].title}
                      </span>
                      <span aria-hidden="true" className="mt-1 block h-2 rounded-sm bg-surface">
                        <span className="block h-full rounded-sm bg-brand" style={{ width: `${(reached / most) * 100}%` }} />
                      </span>
                    </th>
                    <td className="w-12 py-1.5 text-right align-bottom font-semibold leading-none tabular-nums">{reached}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      <section aria-labelledby="corrections" className="mt-12">
        <h2 id="corrections" className="text-xl font-semibold">
          Corrections
        </h2>
        {corrections.length === 0 ? (
          <p className="mt-2 text-ink-2">Nobody has reported a mistake.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {corrections.map((c) => (
              <li key={c.id} className="py-4">
                <p className="text-sm text-ink-2">
                  <Link href={`/clubs/${c.club_slug}`} className="link">
                    {c.club_name}
                  </Link>
                  , {dateText(c.created_at)}
                </p>
                <p className="mt-1 whitespace-pre-line">{c.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
