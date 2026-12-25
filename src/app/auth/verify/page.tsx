import type { Metadata } from "next";
import { VerifyForm } from "@/components/account/verify-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false }, referrer: "no-referrer" };

export default async function VerifyPage({ searchParams }: PageProps<"/auth/verify">) {
  const { token } = await searchParams;
  return (
    <div className="page page-narrow pb-16 pt-10 sm:pt-14">
      <VerifyForm token={typeof token === "string" ? token : null} />
    </div>
  );
}
