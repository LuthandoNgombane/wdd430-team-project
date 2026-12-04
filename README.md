# NeighbourShare

NeighbourShare helps neighbours borrow and lend items they only need occasionally, such as tools, camping gear, and party equipment. Visitors can browse items by neighbourhood and category. Signed-in members can share a listing, set its availability, and manage their listings and profile.

- [Live application](https://neighbourshare-nu.vercel.app/)
- [GitHub repository](https://github.com/LuthandoNgombane/wdd430-team-project)

## Team

- Luthando Ngombane
- Sione Uhlig
- Andrea González
- Alexander Mendoza

## Try the app

1. Open the live app, choose **Browse**, filter by neighbourhood or category, and open an item to see its details and available dates.
2. Sign in with the demo credentials provided in Canvas, or create a member account. The app uses Auth.js v5 with email and password.
3. Use a demo account to create a listing with a photo and availability dates, then open it to edit its details. Open **Profile** to update your member information.
4. On a build with borrow requests enabled, sign in as a different member to request the listing. Use the owner's account to approve it once the reservation dashboard is available.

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

The app uses the Next.js App Router, TypeScript, React, Tailwind CSS, Auth.js, and PostgreSQL through `pg`. The client profile form sends updates to `PATCH /api/users/me`. The route handler checks the session, validates the input, and writes the update to PostgreSQL.

| Route | Methods and behaviour |
| --- | --- |
| `/api/listings` | `GET` lists active items and supports neighbourhood/category filters. `POST` creates a listing for the signed-in member. |
| `/api/listings/[id]` | `GET` returns listing details. An owner can use `PATCH` to edit or `DELETE` to hide their listing, subject to existing borrow requests. |
| `/api/users` | `POST` registers a member. |
| `/api/users/me` | Signed-in members use `GET` to read or `PATCH` to update their own profile. |
| `/api/users/[id]` | `GET` returns a public member profile. |
| `/api/uploads` | `POST` handles authenticated listing photo uploads. Allowed formats are JPEG, PNG, and WebP, up to 5 MB. |
| `/api/auth/[...nextauth]` | Auth.js sign-in and session endpoints. |

## Verification

Run these commands from `neighbourshare/`:

```bash
npm run lint
npm run test:db
npm run test:listings
npm run test:profiles
npm run build
```

The database-backed tests use isolated PGlite fixtures. The production build requires the app environment and database configuration.

## Known limitations and opportunities

- A listing has one continuous availability range. Browse filters cover neighbourhood and category.
- Member email verification is tracked as a future improvement in [Issue #34](https://github.com/LuthandoNgombane/wdd430-team-project/issues/34).
- The [borrow request API and form](https://github.com/LuthandoNgombane/wdd430-team-project/pull/49), [reservation dashboard](https://github.com/LuthandoNgombane/wdd430-team-project/issues/27), and [loading, error, and empty states](https://github.com/LuthandoNgombane/wdd430-team-project/pull/57) are tracked separately. Verify the deployed revision before demonstrating these features.
