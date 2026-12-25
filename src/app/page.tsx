import { Scene } from "@/components/home/scene";
import { Start } from "@/components/home/start";
import { QUIZ } from "@/config/quiz";

export default function HomePage() {
  return (
    <>
      <div className="page py-10 sm:py-12">
        <h1 className="max-w-3xl text-[2.5rem] font-semibold leading-[1.08] tracking-tight sm:text-6xl">Find a club that fits your week</h1>
        <p className="mt-4 max-w-xl text-lg sm:text-xl">
          Tell us what you like and how much time you have, and you&apos;ll get three Berkeley tech or consulting clubs to look at, plus a wild card.
        </p>
        <div className="mt-7">
          <Start />
        </div>
        <p className="mt-4 text-ink-2">{QUIZ.length} questions, mostly one tap each. It takes about 3 minutes.</p>
      </div>
      <Scene />
    </>
  );
}
