# NeighbourShare

NeighbourShare helps neighbours borrow and lend items they only need occasionally, such as tools, camping gear, and party equipment. Visitors can browse items by neighbourhood and category. Signed-in members can share a listing, request to borrow a neighbour's item, approve or reject requests for their own items, mark borrowed items as returned, and manage their listings and profile from a personal dashboard.

- [Live application](https://neighbourshare-nu.vercel.app/)
- [GitHub repository](https://github.com/LuthandoNgombane/wdd430-team-project)
- [Product demo video](PASTE-YOUR-VIDEO-LINK-HERE)

## Team

- Luthando Ngombane
- Sione Uhlig
- Andrea González
- Alexander Mendoza

## Product demo summary

Most households own tools and equipment they use only a few times a year, such as a pressure washer, a camping tent, or a set of folding tables. Buying these items is expensive and wasteful, while borrowing from neighbours usually depends on already knowing who owns what. NeighbourShare solves this by giving a neighbourhood one place to see what is available nearby, ask to borrow it for specific dates, and keep track of who has what.

The app is built for members of a local community: people who want to save money by borrowing instead of buying, and people who are happy to lend items that would otherwise sit unused. Visitors can browse and filter listings without an account. Members sign up with their neighbourhood, publish listings with a photo and availability dates, and manage everything from their dashboard. Contact details stay private and are only shared with a borrower once the owner approves their request.

The most important flow is the borrow cycle. An owner lists an item; a neighbour finds it under **Browse** and sends a borrow request with dates and a message; the owner sees it under **Incoming requests** on their dashboard and approves it; the borrower then sees the approval and the owner's contact details under **My requests**; and once the item comes back, the owner marks it as returned. The app prevents double-booking: two overlapping requests can never both be approved, and a request the borrower cancelled can't be approved a moment later. Together, this turns an informal favour into a simple, trustworthy process.

## Try the app

1. Open the live app, choose **Browse**, filter by neighbourhood or category, and open an item to see its details and available dates.
2. Sign in with the demo credentials provided in Canvas, or create a member account. The app uses Auth.js v5 with email and password.
3. Create a listing with a photo and availability dates, then open it to edit its details. Open **Profile** to update your member information.
4. Sign in as a different member, open the listing, and choose **Request to borrow**. Back on the owner's **Dashboard**, approve the request under **Incoming requests**, then choose **Mark as returned**. The borrower sees each status change, and the owner's contact details after approval, under **My requests**.

## Run locally

Use Node.js 20.12 or later, npm, and a PostgreSQL database. Neon is the hosted database used by the project.

```bash
cd neighbourshare
npm ci
```

Copy `.env.example` to `.env.local` and set the values below.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL. Use the Neon pooled URL with `sslmode=require` for hosted databases. |
| `AUTH_SECRET` | Auth.js session secret. Generate a unique value with `openssl rand -base64 32` or `npx auth secret`. |
| `SEED_PASSWORD` | Password for newly seeded demo accounts. Set it only when running the seed command. Use at least eight characters and at most 72 UTF-8 bytes. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for hosted photo uploads. Local development can save photos to `public/uploads` without it. |

```bash
npm run db:check
npm run db:migrate
npm run seed
npm run dev
```

Open [localhost:3000](http://localhost:3000). The seed uses the eight neighbourhoods in [db/neighborhoods.json](neighbourshare/db/neighborhoods.json) and creates demo listings, borrow requests, and three demo accounts (`demo1@example.com`, `demo2@example.com`, and `demo3@example.com`). Re-running the seed preserves existing demo account passwords. Keep `.env.local` out of Git.

## Deploy to Vercel

1. Import this repository, set **Root Directory** to `neighbourshare`, select the Next.js framework preset, and use `main` as the production branch.
2. Set `DATABASE_URL`, `AUTH_SECRET`, and `BLOB_READ_WRITE_TOKEN` in the production environment. Use separate credentials and a separate database for previews where possible.
3. Run `npm run db:migrate` against the target database before deploying. Load demo data intentionally with `npm run seed` when preparing the grading environment.
4. Deploy and verify public access, sign-in, and listing photo uploads. For a local production run with `npm run build` and `npm start`, set `AUTH_TRUST_HOST=true`.

## Architecture and API

The app uses the Next.js App Router, TypeScript, React, Tailwind CSS, Auth.js, and PostgreSQL through `pg`. Pages are server components that read from the database directly; interactive parts are small client components that call the route handlers below. For example, the dashboard's **Approve**, **Reject**, **Cancel request**, and **Mark as returned** buttons call `PATCH /api/requests/[id]` or `POST /api/requests/[id]/completion`, and the profile form sends updates to `PATCH /api/users/me`. Each route handler checks the session, validates the input, and writes to PostgreSQL; changes to a borrow request run inside a database transaction.

| Route | Methods and behaviour |
| --- | --- |
| `/api/listings` | `GET` lists active items and supports neighbourhood/category filters. `POST` creates a listing for the signed-in member. |
| `/api/listings/[id]` | `GET` returns listing details. An owner can use `PATCH` to edit or `DELETE` to hide their listing, subject to existing borrow requests. |
| `/api/requests` | Signed-in members use `GET` to list the requests they are part of (optional `role=owner` or `role=borrower`, and `status` filters) or `POST` to send a borrow request with dates and a message. |
| `/api/requests/[id]` | `GET` returns one request to its borrower or owner. `PATCH` lets the owner approve or reject, or the borrower cancel, a pending request. Overlapping approvals are refused, and a change that loses a race gets `409` "This request was already updated." |
| `/api/requests/[id]/completion` | `POST` lets the owner mark an approved borrow as returned (status `completed`). |
| `/api/users` | `POST` registers a member. |
| `/api/users/me` | Signed-in members use `GET` to read or `PATCH` to update their own profile. |
| `/api/users/[id]` | `GET` returns a public member profile. |
| `/api/uploads` | `POST` handles authenticated listing photo uploads. Allowed formats are JPEG, PNG, and WebP, up to 5 MB. |
| `/api/auth/[...nextauth]` | Auth.js sign-in and session endpoints. |

## Verification

Run these commands from `neighbourshare/`:

```bash
npm run lint
npm run format:check
npm run test:db
npm run test:listings
npm run test:profiles
npm run test:dashboard
npm run test:completion
npm run test:races
npm run build
```

The database-backed tests use isolated PGlite fixtures. `test:races` also includes an optional test that fires simultaneous requests at a real PostgreSQL database; it only runs when `TEST_DATABASE_URL` points to an empty test database, never the shared one. Run `npm run format` to apply the project's Prettier style. The production build requires the app environment and database configuration.

## Known limitations and opportunities

- A listing has one continuous availability range. Browse filters cover neighbourhood and category.
- Member email verification is tracked as a future improvement in [Issue #34](https://github.com/LuthandoNgombane/wdd430-team-project/issues/34).
- Members are not notified by email when a request is sent, approved, or rejected; they see changes on their dashboard.
- Photos uploaded during local development without `BLOB_READ_WRITE_TOKEN` are saved only on that developer's computer, so other environments show them as missing.
- After an owner deletes a listing, its past requests stay on both dashboards, and the listing link leads to a "not found" page.
- Tests run locally; adding a GitHub Actions workflow would run them automatically on every pull request.
