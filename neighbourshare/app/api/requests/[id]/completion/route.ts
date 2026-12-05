import { getCurrentUserId } from "@/lib/auth/current-user";
import { withTransaction } from "@/lib/db";
import { completeRequest } from "@/lib/requests/completion";

/** The owner marks an approved borrow as returned. */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/requests/[id]/completion">,
) {
  const userId = await getCurrentUserId(request);
  if (!userId)
    return Response.json({ error: "Sign in to continue." }, { status: 401 });

  const { id } = await ctx.params;
  const result = await withTransaction((tx) => completeRequest(tx, userId, id));
  return result.kind === "error"
    ? Response.json({ error: result.error }, { status: result.status })
    : Response.json({ request: result.request });
}
