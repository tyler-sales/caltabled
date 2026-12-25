"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sprite, quizSprite } from "@/components/sprite";
import { QUIZ } from "@/config/quiz";
import { accentVars } from "@/lib/client/accent";
import { ApiError, errorText, send, track } from "@/lib/client/api";
import { furthestIndex, isAnswered, isComplete, pickProblem, WISH_MAX, type Draft, type DraftAnswers } from "@/lib/client/draft";
import { plural } from "@/lib/client/format";
import { arriveAt, finishDraft, updateDraft, useDraft } from "@/lib/client/quiz-store";
import { countInPlay } from "@/lib/matching/filter";
import type { ClubFacets, QuestionId } from "@/lib/types";
import { Options } from "./options";

const SUBMIT = "Show my matches";
/** Fewer than this can't fill three matches and a wild card. */
const ENOUGH = 4;

type Cut = { question: QuestionId; from: number; to: number };

/** How far the list shrank because of one answer. */
function cutBy(question: QuestionId, answers: DraftAnswers, facets: ClubFacets[]): Cut | null {
  const from = countInPlay({ ...answers, [question]: undefined }, facets);
  const to = countInPlay(answers, facets);
  return to < from ? { question, from, to } : null;
}

/** Changes the question in the address without adding a history entry. */
function stay(id: QuestionId) {
  window.history.replaceState(null, "", `/quiz?q=${id}`);
}

export function Quiz({ facets }: { facets: ClubFacets[] }) {
  const draft = useDraft();
  if (!draft) return <QuizPlaceholder />;
  return <Screen draft={draft} facets={facets} />;
}

/** Same outline as a question, so nothing jumps when progress has loaded. */
export function QuizPlaceholder() {
  return (
    <div className="accented flex flex-1 flex-col" style={accentVars(QUIZ[0].accent)}>
      <div className="min-h-52 bg-tint md:min-h-0 md:w-[38%] md:flex-1">
        <p className="page py-6 text-ink-2" role="status">
          Opening the quiz
        </p>
        <noscript>
          <p className="page">The quiz needs JavaScript. Turn it on in your browser, then reload this page.</p>
        </noscript>
      </div>
    </div>
  );
}

function Screen({ draft, facets }: { draft: Draft; facets: ClubFacets[] }) {
  const router = useRouter();
  const asked = useSearchParams().get("q");
  const { answers } = draft;

  // The address decides which question shows, so refresh, back and forward all work. Nobody can skip past a gap.
  const wanted = QUIZ.findIndex((q) => q.id === (asked ?? draft.at));
  const index = Math.min(Math.max(wanted, 0), furthestIndex(answers));
  const question = QUIZ[index];
  const isLast = index === QUIZ.length - 1;

  const [cut, setCut] = useState<Cut | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState<"no" | "yes" | "done">("no");
  const [failure, setFailure] = useState<string | null>(null);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef<QuestionId | null>(null);

  const inPlay = countInPlay(answers, facets);
  const done = sending === "done";

  useEffect(() => {
    if (done) return;
    if (asked !== question.id) stay(question.id);
    const attempt_id = draft.attempt_id;
    const news = arriveAt(question.id);
    if (news.first) track({ type: "quiz_start", attempt_id });
    if (news.reached) track({ type: "question_reached", attempt_id, question_id: question.id });
  }, [asked, done, draft.attempt_id, question.id]);

  useEffect(() => {
    if (shown.current !== null && shown.current !== question.id) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    }
    shown.current = question.id;
  }, [question.id]);

  useEffect(() => {
    // Browser back and forward: messages about the last answer no longer apply.
    const clear = () => {
      setCut(null);
      setProblem(null);
      setFailure(null);
    };
    window.addEventListener("popstate", clear);
    return () => window.removeEventListener("popstate", clear);
  }, []);

  function save(value: string | string[]) {
    updateDraft((d) => ({ answers: { ...d.answers, [question.id]: value } as DraftAnswers }));
    setProblem(null);
  }

  function goForward(next: DraftAnswers) {
    setProblem(null);
    setCut(cutBy(question.id, next, facets));
    window.history.pushState({ cameFrom: question.id }, "", `/quiz?q=${QUIZ[index + 1].id}`);
  }

  /** A tap, Enter or Space on a single choice: save it and move on in one step. */
  function choose(value: string) {
    if (busy.current) return;
    save(value);
    goForward({ ...answers, [question.id]: value } as DraftAnswers);
  }

  function goBack() {
    const previous = QUIZ[index - 1];
    setCut(null);
    setProblem(null);
    setFailure(null);
    // Undo our own step when we can, so the browser's back button doesn't fill up with repeats.
    const state = window.history.state as { cameFrom?: string } | null;
    if (state?.cameFrom === previous.id) window.history.back();
    else stay(previous.id);
  }

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setSending("yes");
    setFailure(null);
    const body = { ...answers, wish: answers.wish?.trim() || undefined };
    const post = (attempt_id: string) => send<{ id: string }>("POST", "/api/matches", { answers: body, attempt_id });
    try {
      let attempt = draft.attempt_id;
      const { id } = await post(attempt).catch((error) => {
        if (!(error instanceof ApiError && error.status === 409)) throw error;
        // An earlier try was saved but its reply, and the cookie with it, got lost. Send it as a new attempt.
        attempt = crypto.randomUUID();
        updateDraft(() => ({ attempt_id: attempt }));
        return post(attempt);
      });
      track({ type: "quiz_finish", attempt_id: attempt, response_id: id });
      setSending("done");
      finishDraft(id);
      router.replace(`/results/${id}`);
    } catch (error) {
      busy.current = false;
      setSending("no");
      setFailure(errorText(error));
    }
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const missing = pickProblem(question, answers);
    if (missing) return setProblem(missing);
    if (isLast) void submit();
    else goForward(answers);
  }

  const progress = `Question ${index + 1} of ${QUIZ.length}`;
  const picks = answers[question.id];
  const picked = Array.isArray(picks) ? picks : [];
  const full = question.kind === "multi" && picked.length === question.max;
  const canContinue = question.kind !== "single" || isAnswered(question, answers);
  const canFinishEarly = !isLast && isComplete(answers);

  return (
    <form onSubmit={onSubmit} noValidate className="accented flex flex-1 flex-col md:flex-row" style={accentVars(question.accent)}>
      <div className="bg-tint transition-colors duration-300 md:flex md:w-[38%] md:flex-col">
        <div className="page pb-5 pt-2 md:flex md:max-w-none md:flex-1 md:flex-col md:pb-10 md:pl-[max(1.25rem,calc((100vw-68rem)/2+1.25rem))] md:pr-8 md:pt-6">
          <div className="flex min-h-11 items-center justify-between gap-4 text-[0.9375rem]">
            {index > 0 ? (
              <button type="button" onClick={goBack} disabled={sending !== "no"} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 font-medium text-accent">
                <svg aria-hidden="true" width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7.5 1.5l-6 6 6 6" />
                </svg>
                Back
              </button>
            ) : (
              <span />
            )}
            <span className="tabular-nums text-ink-2">
              {index + 1} of {QUIZ.length}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={1}
            aria-valuemax={QUIZ.length}
            aria-valuenow={index + 1}
            aria-valuetext={progress}
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]"
          >
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${((index + 1) / QUIZ.length) * 100}%` }} />
          </div>
          <div className="flex justify-center pt-5 md:flex-1 md:items-center md:pt-0">
            <Sprite key={question.sprite} src={quizSprite(question.sprite)} scale={3} alt={question.spriteAlt} className="arrive md:hidden" />
            <Sprite key={`${question.sprite}-large`} src={quizSprite(question.sprite)} scale={8} alt={question.spriteAlt} className="arrive max-md:hidden" />
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div key={question.id} className="arrive mx-auto w-full max-w-2xl flex-1 px-5 pb-6 pt-6 md:px-10 md:pt-14">
          <h1 ref={heading} tabIndex={-1} id="question" className="text-[1.75rem] font-semibold leading-tight tracking-tight md:text-4xl">
            {question.title}
          </h1>
          {question.help && (
            <p id="question-help" className="mt-2 text-ink-2 md:text-lg">
              {question.help}
            </p>
          )}
          {question.kind === "text" ? (
            <Wish value={answers.wish ?? ""} onChange={save} />
          ) : (
            <Options question={question} picked={typeof picks === "string" ? [picks] : picked} onPick={save} onChoose={choose} />
          )}
        </div>

        <div className="sticky bottom-0 border-t [@media(max-height:32rem)]:static border-line bg-bg">
          <div className="mx-auto w-full max-w-2xl px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-10">
            <div role="alert">
              {problem && <p className="mb-2 font-medium text-danger">{problem}</p>}
              {failure && <p className="mb-2 font-medium text-danger">{failure} Your answers are still here, so you can try again.</p>}
            </div>
            {full && !problem && question.max !== question.min && (
              <p className="mb-2 text-sm text-ink-2">That&apos;s all {question.max}. Unpick one to swap it.</p>
            )}
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <InPlay count={inPlay} total={facets.length} cut={cut} />
              <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
                {canFinishEarly && (
                  <button type="button" onClick={() => void submit()} disabled={sending !== "no"} className="btn btn-quiet sm:whitespace-nowrap max-sm:flex-auto max-sm:px-3">
                    {sending === "no" ? SUBMIT : "Finding your clubs"}
                  </button>
                )}
                {canContinue && (
                  <button type="submit" disabled={sending !== "no"} className="btn whitespace-nowrap max-sm:flex-auto max-sm:px-3">
                    {!isLast ? "Continue" : sending !== "no" ? "Finding your clubs" : failure ? "Try again" : SUBMIT}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" role="status">
        {progress}. {plural(inPlay, "club")} still in play.
      </p>
    </form>
  );
}

function InPlay({ count, total, cut }: { count: number; total: number; cut: Cut | null }) {
  if (total === 0) return <p className="min-w-0 text-sm text-ink-2">No clubs are published yet, so there&apos;s nothing to match.</p>;
  const narrowed = cut && `That narrowed it from ${cut.from} to ${cut.to}.`;
  const few = count === 0 ? "Nothing fits every answer so far." : "That's a short list.";
  return (
    <div className="min-w-0 max-w-md flex-1 basis-56">
      <p>
        <strong className="text-lg font-semibold tabular-nums">{count}</strong> {count === 1 ? "club" : "clubs"} still in play
      </p>
      {count < ENOUGH ? (
        <p className="text-sm text-ink-2">{narrowed ?? few} You can keep going, or go back and loosen an answer.</p>
      ) : (
        narrowed && <p className="text-sm text-ink-2">{narrowed}</p>
      )}
    </div>
  );
}

function Wish({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="mt-6">
      <textarea
        id="wish"
        aria-labelledby="question"
        aria-describedby="question-help wish-left"
        rows={5}
        maxLength={WISH_MAX}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field resize-y"
      />
      <p id="wish-left" className="mt-2 text-sm tabular-nums text-ink-2">
        {WISH_MAX - value.length} characters left
      </p>
    </div>
  );
}
