import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="py-12 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-4 text-muted">
        The page may have moved or the link may be out of date.
      </p>
      <Link href="/listings" className={buttonClasses("primary", "mt-6")}>
        Back to Browse
      </Link>
    </div>
  );
}
