import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import type { DashboardRequest } from "@/lib/dashboard/service";
import { formatDate } from "./format-date";
import { RequestActions } from "./request-actions";

type IncomingRequestsProps = {
  requests: DashboardRequest[];
  /** Used for the empty state: no listings means nothing can be requested yet. */
  hasListings: boolean;
  signInHref: string;
};

export function IncomingRequests({
  requests,
  hasListings,
  signInHref,
}: IncomingRequestsProps) {
  return (
    <section aria-labelledby="incoming-heading">
      <h2 id="incoming-heading" className="mb-4 text-2xl font-semibold">
        Incoming requests{" "}
        <span className="text-muted">({requests.length})</span>
      </h2>

      {requests.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface px-6 py-8 text-center">
          <p className="font-semibold">
            No one has asked to borrow your items yet.
          </p>
          <p className="mt-1 text-muted">
            {hasListings
              ? "When a neighbor sends a request, it shows up here for you to approve or reject."
              : "Create a listing so neighbors can ask to borrow it."}
          </p>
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
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {request.listingTitle}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted">
                    From{" "}
                    <Link
                      href={`/members/${request.borrowerId}`}
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      {request.otherMemberName}
                    </Link>{" "}
                    · {formatDate(request.startDate)} –{" "}
                    {formatDate(request.endDate)}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </div>

              <p className="max-w-prose whitespace-pre-line break-words">
                {request.message}
              </p>

              {request.status === "pending" && (
                <RequestActions
                  requestId={request.id}
                  actions={["approved", "rejected"]}
                  context={`${request.listingTitle} from ${request.otherMemberName}`}
                  signInHref={signInHref}
                />
              )}

              {request.status === "approved" && (
                <RequestActions
                  requestId={request.id}
                  actions={["completed"]}
                  context={`${request.listingTitle} borrowed by ${request.otherMemberName}`}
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
