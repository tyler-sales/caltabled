"use client";

import Link from "next/link";
import { track } from "@/lib/client/api";
import { readFinished } from "@/lib/client/quiz-store";

type Props = { href: string; slug: string; responseId: string; className?: string; children: React.ReactNode };

/** A link to a club, inside or outside the site, that counts the click against this result. */
export function ClubLink({ href, slug, responseId, className, children }: Props) {
  const onClick = () =>
    track({
      type: "club_click",
      // Someone opening a shared or saved result has no attempt of their own here.
      attempt_id: readFinished(responseId)?.attempt_id ?? crypto.randomUUID(),
      response_id: responseId,
      club_slug: slug,
    });
  if (href.startsWith("/")) {
    return (
      <Link href={href} onClick={onClick} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} onClick={onClick} onAuxClick={onClick} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
