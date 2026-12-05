import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../scripts/database.mjs";
import { seed } from "../scripts/seed-data.mjs";
import { getDashboard } from "../lib/dashboard/service.ts";
import { completeRequest } from "../lib/requests/completion.ts";
import { updateRequest } from "../lib/requests/service.ts";

const names = Array.from({ length: 8 }, (_, i) => `Test neighborhood ${i + 1}`);
// Seed data: Alex (user 1) owns all 8 listings. Listing 1 has a request in each status:
// Sione (user 2) sent the pending, rejected and completed ones,
// Luthando (user 3) sent the approved and cancelled ones.
const ALEX = "43000000-0000-4000-8000-000000000001";
const SIONE = "43000000-0000-4000-8000-000000000002";
const LUTHANDO = "43000000-0000-4000-8000-000000000003";
const PENDING = "43000000-0000-4000-8002-000000000001";

async function setup() {
  const db = new PGlite();
  // PGlite needs exec for the migration's multi-statement SQL.
  const client = {
    query: (sql, params) =>
      sql.includes("CREATE TABLE neighborhoods")
        ? db.exec(sql)
        : db.query(sql, params),
  };
  await migrate(client);
  await seed(client, names, "TestingOnly123");
  return db;
}

async function idWithStatus(db, status) {
  const { rows } = await db.query(
    "SELECT id FROM borrow_requests WHERE status = $1 LIMIT 1",
    [status],
  );
  return rows[0].id;
}

test("mark as returned", async (t) => {
  const db = await setup();
  const complete = (user, id) =>
    db.transaction((tx) => completeRequest(tx, user, id));
  try {
    await t.test("only the owner can mark a borrow as returned", async () => {
      const approved = await idWithStatus(db, "approved");
      for (const user of [LUTHANDO, SIONE]) {
        const result = await complete(user, approved);
        assert.equal(result.kind, "error");
        assert.equal(result.status, 403);
      }
      // Sione isn't part of this request at all, so the request is hidden from her.
      assert.equal(
        (await complete(SIONE, approved)).error,
        "Only participants can view this request.",
      );
    });

    await t.test(
      "only approved borrows can be marked as returned",
      async () => {
        for (const status of ["pending", "rejected", "cancelled"]) {
          const result = await complete(ALEX, await idWithStatus(db, status));
          assert.equal(result.status, 409, status);
          assert.equal(
            result.error,
            "Only approved borrows can be marked as returned.",
          );
        }
      },
    );

    await t.test("the owner marks an approved borrow as returned", async () => {
      const approved = await idWithStatus(db, "approved");
      const result = await complete(ALEX, approved);
      assert.equal(result.kind, "ok");
      assert.equal(result.request.status, "completed");

      const again = await complete(ALEX, approved);
      assert.equal(again.status, 409);
      assert.equal(again.error, "This item was already marked as returned.");
    });

    await t.test("the completed status shows for both members", async () => {
      const owner = await getDashboard(db, ALEX);
      const borrower = await getDashboard(db, LUTHANDO);
      assert.equal(
        owner.incoming.filter((r) => r.status === "completed").length,
        2,
      );
      assert.ok(borrower.outgoing.some((r) => r.status === "completed"));
      // Contact details were only for the approved borrow; they go away once it's completed.
      assert.ok(borrower.outgoing.every((r) => r.ownerContact === null));
    });

    await t.test("a completed borrow can't be changed afterwards", async () => {
      const completed = await idWithStatus(db, "completed");
      for (const [user, status] of [
        [ALEX, "approved"],
        [ALEX, "rejected"],
        [LUTHANDO, "cancelled"],
      ]) {
        const result = await db.transaction((tx) =>
          updateRequest(tx, user, completed, { status }),
        );
        assert.equal(result.kind, "error");
      }
    });

    await t.test("unknown or invalid request ids are not found", async () => {
      assert.equal((await complete(ALEX, "not-a-uuid")).status, 404);
      assert.equal(
        (await complete(ALEX, "43000000-0000-4000-8002-999999999999")).status,
        404,
      );
    });

    await t.test("a request approved later can then be completed", async () => {
      assert.equal(
        (
          await db.transaction((tx) =>
            updateRequest(tx, ALEX, PENDING, { status: "approved" }),
          )
        ).kind,
        "ok",
      );
      assert.equal((await complete(ALEX, PENDING)).kind, "ok");
    });
  } finally {
    await db.close();
  }
});
