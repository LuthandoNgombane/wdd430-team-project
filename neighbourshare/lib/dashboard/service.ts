// Dashboard queries. The page passes in the database, so these functions can
// also be tested against an in-memory Postgres (see tests/dashboard.test.mjs).
import type { Queryable } from "../listings/service.ts";
import { listRequests } from "../requests/service.ts";

/** One of the member's own listings, with how many requests wait for a decision. */
export type OwnListing = {
  id: string;
  title: string;
  category: string;
  availableFrom: string;
  availableTo: string;
  pendingCount: number;
};

type RequestRow = Awaited<ReturnType<typeof listRequests>>[number];

/** A request plus the name of the other member, ready to show on the dashboard. */
export type DashboardRequest = RequestRow & {
  /** The borrower on incoming requests, the owner on the member's own requests. */
  otherMemberName: string;
};

export type Dashboard = {
  listings: OwnListing[];
  /** Requests other members sent for this member's items. */
  incoming: DashboardRequest[];
  /** Requests this member sent. */
  outgoing: DashboardRequest[];
};

/** The member's active listings, newest first. Deleted (inactive) listings are left out. */
export async function listOwnListings(
  db: Queryable,
  ownerId: string,
): Promise<OwnListing[]> {
  const { rows } = await db.query(
    `SELECT l.id, l.title, l.category,
            l.available_from::text AS "availableFrom",
            l.available_to::text AS "availableTo",
            (SELECT count(*) FROM borrow_requests r
             WHERE r.listing_id = l.id AND r.status = 'pending')::int AS "pendingCount"
     FROM listings l
     WHERE l.owner_id = $1 AND l.status = 'active'
     ORDER BY l.created_at DESC, l.id`,
    [ownerId],
  );
  return rows as OwnListing[];
}

/** Names only: the dashboard never needs anything else about other members. */
async function memberNames(
  db: Queryable,
  ids: string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { rows } = await db.query(
    `SELECT id, name FROM users WHERE id = ANY($1::uuid[])`,
    [ids],
  );
  return new Map(
    (rows as { id: string; name: string }[]).map((row) => [row.id, row.name]),
  );
}

/** Everything the dashboard shows for one member, in a few queries. */
export async function getDashboard(
  db: Queryable,
  userId: string,
): Promise<Dashboard> {
  const [listings, incomingRows, outgoingRows] = await Promise.all([
    listOwnListings(db, userId),
    listRequests(db, userId, "owner", null),
    listRequests(db, userId, "borrower", null),
  ]);

  const names = await memberNames(db, [
    ...new Set([
      ...incomingRows.map((r) => r.borrowerId),
      ...outgoingRows.map((r) => r.ownerId),
    ]),
  ]);
  const withName = (
    request: RequestRow,
    otherId: string,
  ): DashboardRequest => ({
    ...request,
    otherMemberName: names.get(otherId) ?? "A former member",
  });

  return {
    listings,
    incoming: incomingRows.map((r) => withName(r, r.borrowerId)),
    outgoing: outgoingRows.map((r) => withName(r, r.ownerId)),
  };
}
