import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import type { DashboardRequest } from "@/lib/dashboard/service";
import { formatDate } from "./format-date";
import { RequestActions } from "./request-actions";

type MyRequestsProps = {
  requests: DashboardRequest[];
  signInHref: string;
};

export function MyRequests({ requests, signInHref }: MyRequestsProps) {
  return (
    <section aria-labelledby="my-requests-heading">
      <h2 id="my-requests-heading" className="mb-4 text-2xl font-semibold">
        My requests <span className="text-muted">({requests.length})</span>
      </h2>

      {requests.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface px-6 py-8 text-center">
          <p className="font-semibold">
            You haven&apos;t asked to borrow anything yet.
          </p>
          <p className="mt-1 text-muted">
            Find something you need from a neighbor.
          </p>
          <Link href="/listings" className={buttonClasses("primary", "mt-4")}>
            Browse items
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {requests.map((request) => (
            <li
              key={request.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-lg font-semibold">
                    <Link
                      href={`/listings/${request.listingId}`}
                      className="text-primary-hover underline underline-offset-4 hover:underline"
                    >
                      {request.listingTitle}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted">
                    Owned by{" "}
                    <Link
                      href={`/members/${request.ownerId}`}
                      className="font-medium text-primary-hover underline underline-offset-4"
                    >
                      {request.otherMemberName}
                    </Link>{" "}
                    · {formatDate(request.startDate)} –{" "}
                    {formatDate(request.endDate)}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </div>

              {/* Contact details are only sent by the server once the owner approves. */}
              {request.status === "approved" && request.ownerContact && (
                <div className="rounded-md border border-primary bg-primary/10 p-3">
                  <p className="font-semibold">
                    Contact {request.otherMemberName}
                  </p>
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="font-medium">Email</dt>
                    <dd className="min-w-0 break-words">
                      <a
                        href={`mailto:${request.ownerContact.email}`}
                        className="text-primary underline underline-offset-4"
                      >
                        {request.ownerContact.email}
                      </a>
                    </dd>
                    {request.ownerContact.phone && (
                      <>
                        <dt className="font-medium">Phone</dt>
                        <dd>
                          <a
                            href={`tel:${request.ownerContact.phone.replace(/[^\d+]/g, "")}`}
                            className="text-primary underline underline-offset-4"
                          >
                            {request.ownerContact.phone}
                          </a>
                        </dd>
                      </>
                    )}
                  </dl>
                </div>
              )}

              {request.status === "pending" && (
                <RequestActions
                  requestId={request.id}
                  actions={["cancelled"]}
                  context={request.listingTitle}
                  signInHref={signInHref}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
