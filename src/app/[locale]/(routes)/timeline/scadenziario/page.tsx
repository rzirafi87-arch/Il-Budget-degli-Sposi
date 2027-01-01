"use client";
import Link from "next/link";
import { useLocale } from "next-intl";
import DeadlinePlanner from "@/components/logistics/DeadlinePlanner";
import { deadlineText } from "@/features/logistics/copy";

export default function ScadenziarioPage() {
  const locale = useLocale();
  const c = deadlineText(locale);
  return (
    <section className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-4 flex justify-end">
        <Link href={`/${locale}/dashboard`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50">{c.back}</Link>
      </div>
      <DeadlinePlanner />
    </section>
  );
}
