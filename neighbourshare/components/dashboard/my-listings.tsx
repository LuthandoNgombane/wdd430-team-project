import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import type { OwnListing } from "@/lib/dashboard/service";
import { formatDate } from "./format-date";

export function MyListings({ listings }: { listings: OwnListing[] }) {
  return (
    <section aria-labelledby="my-listings-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="my-listings-heading" className="text-2xl font-semibold">
          My listings <span className="text-muted">({listings.length})</span>
        </h2>
        {listings.length > 0 && (
          <Link href="/listings/new" className={buttonClasses("secondary")}>
            Add a listing
          </Link>
        )}
      </div>

      {listings.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface px-6 py-8 text-center">
          <p className="font-semibold">You haven&apos;t listed anything yet.</p>
          <p className="mt-1 text-muted">
            Share something your neighbors could borrow.
          </p>
          <Link
            href="/listings/new"
            className={buttonClasses("primary", "mt-4")}
          >
            Create a listing
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <li
              key={listing.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm"
            >
              <div className="min-w-0">
                <p className="inline-block rounded-md bg-accent px-2 py-0.5 text-sm font-semibold text-on-accent">
                  {listing.category}
                </p>
                <h3 className="mt-2 break-words text-lg font-semibold">
                  {listing.title}
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Available {formatDate(listing.availableFrom)} –{" "}
                  {formatDate(listing.availableTo)}
                </p>
                {listing.pendingCount > 0 && (
                  <p className="mt-1 text-sm font-medium text-warning">
                    {listing.pendingCount === 1
                      ? "1 request waiting for you"
                      : `${listing.pendingCount} requests waiting for you`}
                  </p>
                )}
              </div>
              <div className="mt-auto flex flex-wrap gap-4">
                <Link
                  href={`/listings/${listing.id}`}
                  className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                >
                  View<span className="sr-only"> {listing.title}</span>
                </Link>
                <Link
                  href={`/listings/${listing.id}/edit`}
                  className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                >
                  Edit<span className="sr-only"> {listing.title}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
