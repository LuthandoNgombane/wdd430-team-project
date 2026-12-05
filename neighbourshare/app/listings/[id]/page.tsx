import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { DeleteListingButton } from "@/components/listings/delete-listing-button";
import { buttonClasses } from "@/components/ui/button";
import { AlertCircleIcon } from "@/components/ui/icons";
import { getCurrentUserId, signInPath } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import {
  countPendingOutsideAvailability,
  getListing,
} from "@/lib/listings/service";
import { SITE_OPEN_GRAPH, summarize } from "@/lib/metadata";

import ListingLoading from "./loading";

// Shared by the page title and the page itself: one database query per request.
const loadListing = cache((id: string) => getListing(getDb(), id));

// The listing's own title, description and photo, so a shared link shows a
// proper preview (#51). Never includes the owner's contact details.
export async function generateMetadata({
  params,
}: PageProps<"/listings/[id]">): Promise<Metadata> {
  const listing = await loadListing((await params).id);
  if (!listing) return { title: "Listing not found" };
  // Condition and area first, so a long description is what gets shortened.
  const description = summarize(
    `${listing.condition} condition · ${listing.neighborhood}. ${listing.description}`,
  );
  return {
    title: listing.title,
    description,
    openGraph: {
      ...SITE_OPEN_GRAPH,
      title: listing.title,
      description,
      type: "article",
      images: [{ url: listing.photoUrl, alt: listing.title }],
    },
  };
}

/** "2026-11-20" -> "Nov 20, 2026", without time zone shifts. */
function formatDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ListingDetailsPage({
  params,
}: PageProps<"/listings/[id]">) {
  return (
    // Reads the listing and the signed-in member, so it loads after the page shell.
    <Suspense fallback={<ListingLoading />}>
      <ListingDetails params={params} />
    </Suspense>
  );
}

async function ListingDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await loadListing(id);
  if (!listing) notFound();

  const userId = await getCurrentUserId();
  const isOwner = userId === listing.owner.id;
  const signIn = signInPath(`/listings/${id}`);
  // Only the owner is told about requests the dates now leave out (#25).
  const pendingOutside = isOwner
    ? await countPendingOutsideAvailability(getDb(), id)
    : 0;

  return (
    <article className="grid gap-8 lg:grid-cols-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-surface">
        <Image
          src={listing.photoUrl}
          alt={listing.title}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <p className="inline-block rounded-md bg-accent px-2 py-0.5 text-sm font-semibold text-on-accent">
            {listing.category}
          </p>
          {/* 31px on phones (long titles wrapped to three lines at 39px), 39px from 640px. */}
          <h1 className="mt-3 break-words text-[1.9375rem] font-bold sm:text-[2.4375rem]">
            {listing.title}
          </h1>
          <p className="mt-2 text-muted">
            Listed by{" "}
            <Link
              href={`/members/${listing.owner.id}`}
              className="font-medium text-primary underline underline-offset-4"
            >
              {listing.owner.name}
            </Link>
          </p>
        </div>

        <p className="max-w-prose whitespace-pre-line">{listing.description}</p>

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="font-semibold">Condition</dt>
          <dd className="text-muted">{listing.condition}</dd>
          <dt className="font-semibold">Neighborhood</dt>
          <dd className="text-muted">{listing.neighborhood}</dd>
          <dt className="font-semibold">Available</dt>
          <dd className="text-muted">
            {formatDate(listing.availableFrom)} –{" "}
            {formatDate(listing.availableTo)}
          </dd>
        </dl>

        {pendingOutside > 0 && (
          <div
            role="status"
            className="flex gap-3 rounded-md border border-warning bg-warning/10 p-4"
          >
            <AlertCircleIcon
              width={20}
              height={20}
              className="mt-0.5 shrink-0 text-warning"
            />
            <div>
              <p className="font-semibold">
                {pendingOutside === 1
                  ? "1 pending request is outside the available dates"
                  : `${pendingOutside} pending requests are outside the available dates`}
              </p>
              <p className="mt-1">
                {pendingOutside === 1 ? "It" : "They"} can&apos;t be approved
                unless you change the dates to include{" "}
                {pendingOutside === 1 ? "it" : "them"} again.
              </p>
            </div>
          </div>
        )}

        {/* The buttons match who is looking: owner, signed-in member or visitor. */}
        {isOwner ? (
          <div className="flex flex-wrap items-start gap-3">
            <Link href={`/listings/${id}/edit`} className={buttonClasses()}>
              Edit
            </Link>
            <DeleteListingButton listingId={id} signInHref={signIn} />
          </div>
        ) : userId ? (
          <div>
            <Link href={`/listings/${id}/request`} className={buttonClasses()}>
              Request to borrow
            </Link>
          </div>
        ) : (
          <div>
            <Link href={signIn} className={buttonClasses()}>
              Sign in to request
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
