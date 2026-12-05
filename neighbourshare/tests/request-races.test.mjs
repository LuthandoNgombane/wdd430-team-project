// Proves the borrow request race protections in lib/requests/service.ts:
//   - approving two overlapping requests never approves both
//   - a request the borrower cancelled can't be approved a moment later
//   - the change that loses gets "This request was already updated."
//
// Part 1 runs on an in-memory database, so it needs no setup.
// Part 2 fires both actions at the same instant over two real connections.
// It only runs when TEST_DATABASE_URL is set, and it deletes and recreates
// requests, so point it at an empty test database, NEVER the team's Neon one.
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { migrate } from "../scripts/database.mjs";
import { seed } from "../scripts/seed-data.mjs";
import {
  createRequest,
  readRequest,
  updateRequest,
} from "../lib/requests/service.ts";

const names = Array.from({ length: 8 }, (_, i) => `Test neighborhood ${i + 1}`);
// Seed data: Alex owns every listing. Sione and Luthando are borrowers.
const ALEX = "43000000-0000-4000-8000-000000000001";
const SIONE = "43000000-0000-4000-8000-000000000002";
const LUTHANDO = "43000000-0000-4000-8000-000000000003";
const ALREADY_UPDATED = "This request was already updated.";

/** A date n days from today as YYYY-MM-DD. Listings are available for the next year. */
function daysFromNow(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function listingId(db, title) {
  const { rows } = await db.query("SELECT id FROM listings WHERE title = $1", [
    title,
  ]);
  return rows[0].id;
}

async function statusOf(db, id) {
  const { rows } = await db.query(
    "SELECT status FROM borrow_requests WHERE id = $1",
    [id],
  );
  return rows[0].status;
}

// ---------------------------------------------------------------------------
// Part 1: one action after the other (in-memory database)
// ---------------------------------------------------------------------------

async function setupMemoryDb() {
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

test("request races, one action after the other", async (t) => {
  const db = await setupMemoryDb();
  // Same as the API routes: every change runs inside one transaction.
  const inTransaction = (work) => db.transaction(work);
  const request = async (borrower, listing, start, end) => {
    const result = await inTransaction((tx) =>
      createRequest(tx, borrower, {
        listingId: listing,
        startDate: daysFromNow(start),
        endDate: daysFromNow(end),
        message: "May I borrow this?",
      }),
    );
    assert.equal(result.kind, "ok", result.error);
    return result.request.id;
  };
  const decide = (user, id, status) =>
    inTransaction((tx) => updateRequest(tx, user, id, { status }));

  try {
    await t.test(
      "approving two overlapping requests never approves both",
      async () => {
        const tent = await listingId(db, "Camping tent");
        const first = await request(SIONE, tent, 10, 12);
        const second = await request(LUTHANDO, tent, 11, 13); // overlaps on day 11 and 12

        assert.equal((await decide(ALEX, first, "approved")).kind, "ok");
        const late = await decide(ALEX, second, "approved");
        assert.equal(late.kind, "error");
        assert.equal(late.status, 409);
        assert.equal(await statusOf(db, first), "approved");
        assert.equal(await statusOf(db, second), "pending");
      },
    );

    await t.test(
      "requests that do not overlap can both be approved",
      async () => {
        const racket = await listingId(db, "Tennis racket");
        const first = await request(SIONE, racket, 10, 12);
        const second = await request(LUTHANDO, racket, 13, 15); // starts the day after

        assert.equal((await decide(ALEX, first, "approved")).kind, "ok");
        assert.equal((await decide(ALEX, second, "approved")).kind, "ok");
      },
    );

    await t.test(
      "a request the borrower cancelled can't be approved a moment later",
      async () => {
        const projector = await listingId(db, "Projector");
        const id = await request(SIONE, projector, 20, 21);

        assert.equal((await decide(SIONE, id, "cancelled")).kind, "ok");
        const late = await decide(ALEX, id, "approved");
        assert.equal(late.status, 409);
        assert.equal(late.error, ALREADY_UPDATED);
        assert.equal(await statusOf(db, id), "cancelled");
      },
    );

    await t.test(
      "an approved request can't be cancelled or rejected afterwards",
      async () => {
        const mixer = await listingId(db, "Stand mixer");
        const id = await request(SIONE, mixer, 20, 21);

        assert.equal((await decide(ALEX, id, "approved")).kind, "ok");
        for (const [user, status] of [
          [SIONE, "cancelled"],
          [ALEX, "rejected"],
        ]) {
          const late = await decide(user, id, status);
          assert.equal(late.status, 409);
          assert.equal(late.error, ALREADY_UPDATED);
        }
        assert.equal(await statusOf(db, id), "approved");
      },
    );

    await t.test(
      "a rejected request can't be approved afterwards",
      async () => {
        const table = await listingId(db, "Folding table");
        const id = await request(LUTHANDO, table, 30, 31);

        assert.equal((await decide(ALEX, id, "rejected")).kind, "ok");
        const late = await decide(ALEX, id, "approved");
        assert.equal(late.error, ALREADY_UPDATED);
        const { request: current } = await readRequest(db, LUTHANDO, id);
        assert.equal(current.status, "rejected");
      },
    );
  } finally {
    await db.close();
  }
});

// ---------------------------------------------------------------------------
// Part 2: both actions at the same instant (real Postgres, optional)
// ---------------------------------------------------------------------------

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;
const ROUNDS = 20;

test(
  "request races, both actions at the same instant",
  {
    skip: TEST_DATABASE_URL
      ? false
      : "set TEST_DATABASE_URL to an empty test database to run this",
  },
  async (t) => {
    const pool = new pg.Pool({ connectionString: TEST_DATABASE_URL, max: 4 });
    // Same as withTransaction in lib/db.ts, but on this test pool.
    const inTransaction = async (work) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    const insertRequest = async (borrower, listing, start, end) => {
      const { rows } = await pool.query(
        `INSERT INTO borrow_requests (listing_id, borrower_id, start_date, end_date, message)
       VALUES ($1, $2, $3, $4, 'Race test') RETURNING id`,
        [listing, borrower, daysFromNow(start), daysFromNow(end)],
      );
      return rows[0].id;
    };
    const decide = (user, id, status) =>
      inTransaction((client) => updateRequest(client, user, id, { status }));

    try {
      await migrate(pool);
      await seed(pool, names, "TestingOnly123");
      const drill = await listingId(pool, "Cordless drill");
      const clearRequests = () =>
        pool.query("DELETE FROM borrow_requests WHERE listing_id = $1", [
          drill,
        ]);

      await t.test(
        `two overlapping approvals at once: exactly one wins (${ROUNDS} rounds)`,
        async () => {
          for (let round = 0; round < ROUNDS; round++) {
            await clearRequests();
            const first = await insertRequest(SIONE, drill, 10, 12);
            const second = await insertRequest(LUTHANDO, drill, 11, 13);

            const results = await Promise.all([
              decide(ALEX, first, "approved"),
              decide(ALEX, second, "approved"),
            ]);
            assert.equal(
              results.filter((r) => r.kind === "ok").length,
              1,
              `round ${round}: both were approved`,
            );
            assert.equal(results.find((r) => r.kind === "error").status, 409);
          }
        },
      );

      await t.test(
        `cancel and approve at once: exactly one wins (${ROUNDS} rounds)`,
        async () => {
          for (let round = 0; round < ROUNDS; round++) {
            await clearRequests();
            const id = await insertRequest(SIONE, drill, 20, 21);

            const [cancel, approve] = await Promise.all([
              decide(SIONE, id, "cancelled"),
              decide(ALEX, id, "approved"),
            ]);
            const winners = [cancel, approve].filter((r) => r.kind === "ok");
            assert.equal(
              winners.length,
              1,
              `round ${round}: both changes succeeded`,
            );
            const loser = cancel.kind === "ok" ? approve : cancel;
            assert.equal(loser.error, ALREADY_UPDATED);
            assert.equal(
              await statusOf(pool, id),
              cancel.kind === "ok" ? "cancelled" : "approved",
            );
          }
        },
      );
      await clearRequests();
    } finally {
      await pool.end();
    }
  },
);
