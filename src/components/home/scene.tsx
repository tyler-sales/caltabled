import { quizSprite, Sprite } from "@/components/sprite";

/** Clubs tabling in front of campus buildings, built from the quiz sprites. Decoration, so screen readers skip it. */
export function Scene() {
  // Each drawing leaves one or two empty rows at the bottom. The negative margins sit it on the ground,
  // and the booths a little lower, so they read as closer.
  return (
    <div aria-hidden="true" className="relative flex min-h-80 flex-1 flex-col justify-end overflow-hidden bg-(--sky)">
      <Sprite src={quizSprite("star")} scale={2} className="absolute right-[7%] top-6 sm:right-[10%]" />
      <div className="relative z-10 flex items-end justify-center">
        <Sprite src={quizSprite("library")} scale={6} className="-mb-3 max-lg:hidden" />
        <Sprite src={quizSprite("booth")} scale={4} className="relative -mb-10" />
        <Sprite src={quizSprite("campanile")} scale={8} className="-mb-4 -mx-14 -z-10 sm:-mx-3" />
        <Sprite src={quizSprite("booth")} scale={4} className="relative -mb-10" />
        <Sprite src={quizSprite("gate")} scale={6} className="-mb-3 max-md:hidden" />
        <Sprite src={quizSprite("backpack")} scale={2} className="-mb-8 -ml-4 max-lg:hidden" />
      </div>
      <div className="h-14 bg-(--ground)" />
    </div>
  );
}
