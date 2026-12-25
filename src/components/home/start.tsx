"use client";

import Link from "next/link";
import { QUIZ } from "@/config/quiz";
import { startOver, useDraft } from "@/lib/client/quiz-store";

/** Starts the quiz, or picks it up again if this browser has answers saved. */
export function Start() {
  const draft = useDraft();
  const answered = draft ? Object.keys(draft.answers).length : 0;
  if (answered === 0) {
    return (
      <Link href="/quiz" className="btn min-h-13 px-7 text-lg max-sm:w-full">
        Start the quiz
      </Link>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Link href="/quiz" className="btn min-h-13 px-7 text-lg max-sm:w-full">
        Keep going from question {QUIZ.findIndex((q) => q.id === draft?.at) + 1}
      </Link>
      <Link href="/quiz" onClick={startOver} className="link link-row">
        Start over
      </Link>
    </div>
  );
}
