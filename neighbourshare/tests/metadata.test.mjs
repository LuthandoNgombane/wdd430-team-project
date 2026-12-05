import test from "node:test";
import assert from "node:assert/strict";
import { DESCRIPTION_LIMIT, siteUrl, summarize } from "../lib/metadata.ts";

test("summarize", async (t) => {
  await t.test("keeps short text as it is, with whitespace tidied", () => {
    assert.equal(
      summarize("  Two batteries,\n\n charger   and bits. "),
      "Two batteries, charger and bits.",
    );
  });

  await t.test(
    "shortens long text at a word boundary and adds an ellipsis",
    () => {
      const long = "Great for driveways, paving, braai areas and cars. ".repeat(
        10,
      );
      const out = summarize(long);
      assert.ok(
        out.length <= DESCRIPTION_LIMIT,
        `got ${out.length} characters`,
      );
      assert.ok(out.endsWith("…"));
      assert.ok(
        !/[\s,.]…$/.test(out),
        "no trailing space or punctuation before the ellipsis",
      );
      assert.ok(
        long.startsWith(out.slice(0, -1)),
        "cut from the start of the text",
      );
    },
  );

  await t.test(
    "never ends with a dangling separator before the ellipsis",
    () => {
      // The cut lands right after "·": it must be dropped, not shown as "Good ·…".
      const out = summarize(
        "Good condition · Lynnwood and more words after",
        26,
      );
      assert.equal(out, "Good condition…");
    },
  );

  await t.test("respects a custom limit", () => {
    assert.ok(summarize("one two three four five six", 12).length <= 12);
  });
});

test("siteUrl", async (t) => {
  await t.test("uses the Vercel production domain, with https", () => {
    assert.equal(
      siteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "neighbourshare-nu.vercel.app",
      }),
      "https://neighbourshare-nu.vercel.app",
    );
  });
  await t.test(
    "an explicit site URL wins, and trailing slashes are dropped",
    () => {
      assert.equal(
        siteUrl({
          NEXT_PUBLIC_SITE_URL: "https://example.org/",
          VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
        }),
        "https://example.org",
      );
    },
  );
  await t.test("falls back to the local dev server", () => {
    assert.equal(siteUrl({}), "http://localhost:3000");
  });
});
