"use client";

import Link from "next/link";
import { plural } from "@/lib/client/format";
import { reopenAnswers } from "@/lib/client/quiz-store";
import type { ResultView } from "@/lib/contracts";

/** Shown when fewer than four clubs passed the filters. */
export function ShortList({ result }: { result: Pick<ResultView, "id" | "in_play" | "total" | "relax" | "is_owner"> }) {
  const { id, in_play, total, relax, is_owner } = result;
  return (
    <section aria-labelledby="short" className="page pb-10">
      <div className="max-w-2xl rounded-2xl bg-surface p-5 sm:p-7">
        <h2 id="short" className="text-xl font-semibold">
          {in_play === 0 ? "No clubs fit your limits" : `Only ${plural(in_play, "club")} ${in_play === 1 ? "fits" : "fit"} your limits`}
        </h2>
        <p className="mt-2">
          {total === 0
            ? "No clubs are published on this site yet, so there was nothing to match you with."
            : `We checked ${plural(total, "club")} against your size, hours and application limits. We'd rather show you a short list than pad it with clubs that don't fit.`}
        </p>
        {relax.length > 0 && (
          <>
            <p className="mt-4 font-medium">{is_owner ? "Changing one answer would open it up:" : "Changing one of these answers would open it up:"}</p>
            <ul className="mt-1">
              {relax.map((option) => (
                <li key={option.question} className="flex items-center justify-between gap-x-4 border-b border-line py-1 last:border-0">
                  <Link href={`/quiz?q=${option.question}`} onClick={() => reopenAnswers(id)} className="link link-row">
                    {option.label}
                  </Link>
                  <span className="flex-none text-ink-2">{plural(option.gains, "more club")}</span>
                </li>
              ))}
            </ul>
            {is_owner && <p className="mt-3 text-sm text-ink-2">Your other answers stay as they are, and you can go straight to new matches.</p>}
          </>
        )}
      </div>
    </section>
  );
}
