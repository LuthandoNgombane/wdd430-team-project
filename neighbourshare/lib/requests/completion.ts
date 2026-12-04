// Marking a borrowed item as returned (User Story 5). Kept apart from
// service.ts so this feature can be reviewed on its own.
import type { Queryable } from "../listings/service.ts";
import { readRequest } from "./service.ts";

type RequestResult = Awaited<ReturnType<typeof readRequest>>;

export async function completeRequest(
  tx: Queryable,
  userId: string,
  id: string,
): Promise<RequestResult> {
  const current = await readRequest(tx, userId, id);
  if (current.kind === "error") return current;
  if (current.request.ownerId !== userId) {
    return {
      kind: "error",
      status: 403,
      error: "Only the owner can mark this item as returned.",
    };
  }

  const { rows } = await tx.query(
    `UPDATE borrow_requests SET status = 'completed'
     WHERE id = $1 AND status = 'approved'
     RETURNING id`,
    [id],
  );
  if (!rows.length) {
    const latest = await readRequest(tx, userId, id);
    return {
      kind: "error",
      status: 409,
      error:
        latest.kind === "ok" && latest.request.status === "completed"
          ? "This item was already marked as returned."
          : "Only approved borrows can be marked as returned.",
    };
  }
  return readRequest(tx, userId, id);
}
