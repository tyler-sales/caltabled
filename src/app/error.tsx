"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <h1 className="text-3xl font-semibold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-3">Something broke on our side. Your quiz answers are still saved in this browser.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn">
          Try again
        </button>
        <Link href="/" className="btn btn-quiet">
          Go to the start page
        </Link>
      </div>
    </div>
  );
}
