import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { migrate } from "../scripts/database.mjs";
import { seed } from "../scripts/seed-data.mjs";
import { getDashboard, listOwnListings } from "../lib/dashboard/service.ts";
import { updateRequest } from "../lib/requests/service.ts";

const names = Array.from({ length: 8 }, (_, i) => `Test neighborhood ${i + 1}`);
// Seed data: Alex (user 1) owns all 8 listings. Listing 1 has five requests:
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

test("dashboard queries", async (t) => {
  const db = await setup();
  try {
    await t.test(
      "my listings: only the member's active listings, with pending counts",
      async () => {
        const listings = await listOwnListings(db, ALEX);
        assert.equal(listings.length, 8);
        const withRequests = listings.find((l) => l.title === "Cordless drill");
        assert.equal(withRequests.pendingCount, 1);
        assert.equal(listings.filter((l) => l.pendingCount > 0).length, 1);
        assert.deepEqual(await listOwnListings(db, SIONE), []);

        await db.query(
          `UPDATE listings SET status = 'inactive' WHERE title = 'Luggage scale'`,
        );
        assert.equal((await listOwnListings(db, ALEX)).length, 7);
      },
    );

    await t.test(
      "incoming requests go to the owner, with the borrower's name",
      async () => {
        const { incoming, outgoing } = await getDashboard(db, ALEX);
        assert.equal(incoming.length, 5);
        assert.equal(outgoing.length, 0);
        const pending = incoming.find((r) => r.id === PENDING);
        assert.equal(pending.status, "pending");
        assert.equal(pending.otherMemberName, "Sione Demo");
        // The owner never gets contact details from the request list.
        assert.ok(incoming.every((r) => r.ownerContact === null));
      },
    );

    await t.test(
      "my requests go to the borrower, with the owner's name and current status",
      async () => {
        const sione = await getDashboard(db, SIONE);
        assert.equal(sione.incoming.length, 0);
        assert.deepEqual(sione.outgoing.map((r) => r.status).sort(), [
          "completed",
          "pending",
          "rejected",
        ]);
        assert.ok(
          sione.outgoing.every((r) => r.otherMemberName === "Alex Demo"),
        );

        const luthando = await getDashboard(db, LUTHANDO);
        assert.deepEqual(luthando.outgoing.map((r) => r.status).sort(), [
          "approved",
          "cancelled",
        ]);
      },
    );

    await t.test(
      "owner contact details only appear on the borrower's approved requests",
      async () => {
        const { outgoing } = await getDashboard(db, LUTHANDO);
        const approved = outgoing.find((r) => r.status === "approved");
        const cancelled = outgoing.find((r) => r.status === "cancelled");
        assert.equal(approved.ownerContact.email, "demo1@example.com");
        assert.equal(cancelled.ownerContact, null);
      },
    );

    await t.test(
      "a new status shows up in both members' sections",
      async () => {
        const result = await updateRequest(db, ALEX, PENDING, {
          status: "rejected",
        });
        assert.equal(result.kind, "ok");
        const owner = await getDashboard(db, ALEX);
        const borrower = await getDashboard(db, SIONE);
        assert.equal(
          owner.incoming.find((r) => r.id === PENDING).status,
          "rejected",
        );
        assert.equal(
          borrower.outgoing.find((r) => r.id === PENDING).status,
          "rejected",
        );
        assert.equal(
          (await listOwnListings(db, ALEX)).every((l) => l.pendingCount === 0),
          true,
        );
      },
    );

    await t.test(
      "a member with nothing gets three empty sections",
      async () => {
        const none = await getDashboard(
          db,
          "43000000-0000-4000-8000-999999999999",
        );
        assert.deepEqual(none, { listings: [], incoming: [], outgoing: [] });
      },
    );
  } finally {
    await db.close();
  }
});
