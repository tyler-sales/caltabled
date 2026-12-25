import type { Metadata } from "next";
import Link from "next/link";
import { quizSprite, Sprite } from "@/components/sprite";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <Sprite src={quizSprite("gate")} scale={4} />
      <h1 className="mt-5 text-3xl font-semibold tracking-tight">There&apos;s nothing at this address</h1>
      <p className="mt-3">The link may be mistyped, or what it pointed to was deleted.</p>
      <Link href="/" className="btn mt-6">
        Go to the start page
      </Link>
    </div>
  );
}
