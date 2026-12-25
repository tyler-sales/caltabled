import type { Metadata } from "next";
import Link from "next/link";
import { QUIZ } from "@/config/quiz";
import { VIBE_SPLIT, WEIGHTS } from "@/config/weights";

export const metadata: Metadata = { title: "About", description: "How caltabled matches you with clubs, what it stores and how to delete it." };

const PARTS: Record<keyof typeof WEIGHTS, [string, string]> = {
  vibe: ["Feel", "size, what a week looks like, the room, structure and who's around you"],
  interests: ["Interests", "how many you share, with extra for the club's main one"],
  goals: ["Goals", "the two things you want to leave with"],
  background: ["Background", "your year and major"],
};
const VIBE_NAMES: Record<keyof typeof VIBE_SPLIT, string> = {
  size: "size",
  format: "a normal week",
  gathering: "how people get together",
  room: "the room",
  structure: "structure",
  role: "your role",
  experience: "experience around you",
};

export default function AboutPage() {
  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">How caltabled works</h1>
      <p className="mt-3 text-lg">You answer {QUIZ.length} questions. A fixed set of rules compares your answers with what clubs say about themselves. No AI model reads your answers.</p>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">Matching</h2>
      <p className="mt-3">
        First we take out clubs that break one of your limits: they need more hours than you have, they need an application when you only want open clubs, or they&apos;re small when you
        asked for large, or the other way around. If a club doesn&apos;t list one of those facts, it stays in and we tell you to check.
      </p>
      <p className="mt-3">Then every club left gets up to 100 points:</p>
      <dl className="mt-5 space-y-5">
        {(Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).map((key) => (
          <div key={key}>
            <dt className="flex items-baseline justify-between gap-4 font-semibold">
              {PARTS[key][0]}
              <span className="tabular-nums">{WEIGHTS[key]} points</span>
            </dt>
            <dd>
              <div aria-hidden="true" className="my-1.5 h-2.5 rounded-sm bg-surface">
                <div className="h-full rounded-sm bg-brand" style={{ width: `${WEIGHTS[key]}%` }} />
              </div>
              <span className="text-ink-2">For {PARTS[key][1]}.</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-ink-2">
        The {WEIGHTS.vibe} points for feel split into{" "}
        {(Object.keys(VIBE_SPLIT) as (keyof typeof VIBE_SPLIT)[]).map((key) => `${VIBE_NAMES[key]} ${VIBE_SPLIT[key]}`).join(", ")}. These numbers are starting guesses, and they may
        change.
      </p>
      <p className="mt-3">
        The top three are your matches. If all three have the same main focus and another club is close behind, it takes the third spot. The wild card is the best fit on goals, feel and
        hours among clubs outside your interests.
      </p>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">Club information</h2>
      <p className="mt-3">
        Facts come from each club&apos;s own site and official campus pages, and a person approves each real club before it shows up. When we can&apos;t find a fact, we write &ldquo;Not
        listed&rdquo; instead of guessing. Vibe scores are our read of the club&apos;s public pages. Clubs marked &ldquo;Test data&rdquo; are made up.
      </p>
      <p className="mt-3">If something&apos;s wrong, use the correction form on the club&apos;s page.</p>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">What we store</h2>
      <p className="mt-3">This is a local build. Everything stays on the computer running it.</p>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>Your answers, including what you write in the last question, and the matches they gave you.</li>
        <li>Which questions you reached and which club links you opened, tied to a random ID and not your name.</li>
        <li>A cookie that shows a result is yours, so only you can delete it or email it.</li>
        <li>Your email address, only if you ask for your results by email.</li>
        <li>A copy of your answers in this browser, so a refresh doesn&apos;t lose your place and you can change an answer later.</li>
      </ul>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">How to delete it</h2>
      <p className="mt-3">
        Open your results and choose &ldquo;Delete my answers&rdquo;. If you signed in by email, go to{" "}
        <Link href="/saved" className="link">
          Saved
        </Link>{" "}
        to delete your email address and every result kept with it. Anonymous counts, like how many people reached each question, stay.
      </p>

      <h2 className="mt-12 text-2xl font-semibold tracking-tight">Who makes this</h2>
      <p className="mt-3">
        caltabled is an independent project. It isn&apos;t affiliated with, or endorsed by, UC Berkeley or any club. The pixel art is original, and none of it copies a club or
        university logo.
      </p>
      <Link href="/quiz" className="btn mt-10">
        Start the quiz
      </Link>
    </div>
  );
}
