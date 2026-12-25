import type { Metadata } from "next";
import { connection } from "next/server";
import { Quiz } from "@/components/quiz/quiz";
import { listClubFacets } from "@/server/clubs";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage() {
  await connection();
  return <Quiz facets={await listClubFacets()} />;
}
