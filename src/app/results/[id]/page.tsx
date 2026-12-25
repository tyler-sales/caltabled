import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { MatchSection } from "@/components/results/match";
import { DeleteAnswers, EmailResults, Retake } from "@/components/results/owner-tools";
import { ShortList } from "@/components/results/short-list";
import { getResult } from "@/server/results";

export const metadata: Metadata = { title: "Your matches", robots: { index: false } };

const COUNT = ["No clubs", "One club", "Two clubs", "Three clubs"];

export default async function ResultPage({ params }: PageProps<"/results/[id]">) {
  await connection();
  const { id } = await params;
  const result = await getResult(id);
  if (!result) notFound();

  const { matches, clubs } = result;
  const top = matches.filter((match) => !match.is_wildcard).length;
  const wild = matches.length > top;
  const title = `${COUNT[top] ?? `${top} clubs`}${top === 0 ? " to show" : " to look at"}${wild ? ", plus a wild card" : ""}`;

  return (
    <>
      <div className="page pb-8 pt-10 sm:pb-10 sm:pt-14">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {!result.short && (
          <p className="mt-2 max-w-2xl text-ink-2 sm:text-lg">
            {result.in_play} of {result.total} clubs fit your size, hours and application limits. These came out on top.
          </p>
        )}
      </div>
      {result.short && <ShortList result={result} />}
      {matches.map((match) => (
        <MatchSection key={match.slug} match={match} club={clubs[match.slug]} responseId={id} />
      ))}
      <div className="mt-auto bg-surface">
        <div className="page py-10 sm:py-14">
          {result.is_owner && (
            <div className="mb-10 grid gap-10 grid-cols-1 md:grid-cols-2 md:gap-14">
              <EmailResults responseId={id} />
              <DeleteAnswers responseId={id} />
            </div>
          )}
          <Retake responseId={id} isOwner={result.is_owner} />
        </div>
      </div>
    </>
  );
}
