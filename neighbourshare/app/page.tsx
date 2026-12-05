import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ListingCard } from "@/components/listings/listing-card";
import { buttonClasses } from "@/components/ui/button";
import { CalendarIcon, RepeatIcon, SearchIcon } from "@/components/ui/icons";
import { getDb } from "@/lib/db";
import { CATEGORIES } from "@/lib/domain";
import { listListings } from "@/lib/listings/service";

// The title comes from the layout's default ("NeighbourShare").
export const metadata: Metadata = {
  description:
    "Borrow tools, camping gear and party supplies from neighbours in your area instead of buying new.",
};

const STEPS = [
  {
    icon: SearchIcon,
    title: "Find an item",
    text: "Browse tools and gear shared by neighbours in your area.",
  },
  {
    icon: CalendarIcon,
    title: "Request the dates",
    text: "Pick the days you need it. The owner approves or rejects your request.",
  },
  {
    icon: RepeatIcon,
    title: "Borrow and return",
    text: "Once approved, you get the owner's contact details to arrange pick-up.",
  },
];

export default function Home() {
  return (
    <div className="space-y-16 pb-8">
      <section className="pt-8 text-center sm:pt-16">
        <h1 className="break-words text-[1.9375rem] font-bold sm:text-[2.4375rem]">
          Welcome to NeighbourShare
        </h1>
        <p className="mx-auto mt-4 max-w-prose text-muted">
          Borrow tools and gear from your neighbours instead of buying new.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/listings" className={buttonClasses()}>
            Browse listings
          </Link>
          {/* Signed-out visitors are sent to sign in first. */}
          <Link href="/listings/new" className={buttonClasses("secondary")}>
            Share an item
          </Link>
        </div>
      </section>

      <Section title="How it works">
        <ol className="grid gap-6 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="rounded-lg border border-border bg-surface p-4 shadow-sm"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-primary text-on-primary">
                <Icon width={20} height={20} />
              </span>
              <h3 className="mt-4 font-semibold">
                <span className="text-muted">{i + 1}. </span>
                {title}
              </h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Reads the database, so it loads after the rest of the page. */}
      <Suspense fallback={<RecentFallback />}>
        <RecentListings />
      </Suspense>

      <Section title="Browse by category">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {CATEGORIES.map((category) => (
            <li key={category}>
              <Link
                href={`/listings?${new URLSearchParams({ category })}`}
                className="flex h-full min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 py-4 text-center font-semibold shadow-sm transition-shadow hover:shadow-md"
              >
                {category}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

async function RecentListings() {
  let listings;
  try {
    listings = await listListings(getDb(), { limit: 4 });
  } catch (error) {
    // The home page is the front door: if the database is briefly unavailable,
    // skip this section instead of replacing the whole page with an error.
    console.error("Home page: could not load recent listings", error);
    return null;
  }
  // Nothing to show yet: leave the section out rather than show an empty grid.
  if (listings.length === 0) return null;
  return (
    <Section
      title="Recently added"
      action={
        <Link
          href="/listings"
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          View all listings <span aria-hidden="true">→</span>
        </Link>
      }
    >
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {listings.map((listing, i) => (
          // Two on phones keeps the page short; all four from 640px up.
          <li
            key={listing.id}
            className={i >= 2 ? "hidden sm:block" : undefined}
          >
            <ListingCard listing={listing} headingLevel={3} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function RecentFallback() {
  return (
    <section>
      <p role="status" className="text-muted">
        Loading recent listings…
      </p>
      <div
        aria-hidden="true"
        className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-[4/3] rounded-lg border border-border bg-surface"
          />
        ))}
      </div>
    </section>
  );
}
