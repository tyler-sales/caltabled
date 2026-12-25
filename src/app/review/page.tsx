import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ReviewQueue } from "@/components/review/review-queue";
import { isLocalAdmin } from "@/server/admin";
import { listReviewQueue } from "@/server/clubs";

export const metadata: Metadata = { title: "Review clubs", robots: { index: false } };

export default async function ReviewPage() {
  await connection();
  if (!isLocalAdmin()) notFound();
  return <ReviewQueue initial={await listReviewQueue()} />;
}
