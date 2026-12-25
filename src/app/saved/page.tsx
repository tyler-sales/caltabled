import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DeleteAccount, SignOut } from "@/components/account/account-tools";
import { Sprite } from "@/components/sprite";
import { dateText } from "@/lib/client/format";
import { listMyResults } from "@/server/results";
import { getSessionUser } from "@/server/session";

export const metadata: Metadata = { title: "Saved results", robots: { index: false } };

export default async function SavedPage() {
  await connection();
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="page page-narrow pb-16 pt-10 sm:pt-14">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Saved results</h1>
        <p className="mt-3 max-w-prose">
          You&apos;re not signed in. To keep results here, finish the quiz and choose &ldquo;Email me my results&rdquo;. The link in that message signs you in, with no password.
        </p>
        <Link href="/quiz" className="btn mt-6">
          Go to the quiz
        </Link>
      </div>
    );
  }

  const results = await listMyResults(user.id);
  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Saved results</h1>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
        <p className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">Signed in as {user.email}</p>
        <SignOut />
      </div>
      {results.length === 0 ? (
        <p className="mt-6">
          Nothing saved yet.{" "}
          <Link href="/quiz" className="link">
            Take the quiz
          </Link>{" "}
          and your matches will show up here.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {results.map((result) => (
            <li key={result.id}>
              <Link href={`/results/${result.id}`} className="group flex flex-col gap-x-6 gap-y-2 py-5 sm:flex-row sm:items-center">
                <span className="flex flex-none gap-2">
                  {result.clubs.map((club) => (
                    <Sprite key={club.slug} src={club.sprite_path} scale={2} />
                  ))}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-brand group-hover:underline">Matches from {dateText(result.created_at)}</span>
                  <span className="block text-ink-2">{result.clubs.map((club) => club.name).join(", ") || "None of these clubs are listed anymore."}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-14">
        <DeleteAccount />
      </div>
    </div>
  );
}
