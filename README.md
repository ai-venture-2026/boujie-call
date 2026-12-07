# Boujie Call

Storefront for Boujie Call, luxury nightwear sent as gifts. Built with Next.js and deployed on Vercel. Shopify holds products, prices, stock, checkout and payment; the site reads them through the Storefront API and hands shoppers to Shopify's hosted checkout.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- Shopify Storefront API for catalog, cart and checkout
- Neon Postgres for Send a Call gifts
- Resend for email
- Vitest and Testing Library for tests

## Run it locally

Requires Node 24.

```bash
npm ci
vercel link
vercel env pull .env.local
npm run dev
```

Open http://localhost:3000. Settings live in Vercel; `vercel env pull` writes them to `.env.local`, which git ignores. The site also runs with no settings at all: it falls back to the catalog in `src/lib/products.ts`, checkout says it opens soon, and nothing is emailed.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm test` | Run every test |
| `npx vitest run tests/<path>` | Run one test file |
| `npm run lint` | ESLint and the TypeScript check |
| `npm run build` | Production build, as Vercel runs it |
| `npm run db:migrate` | Create or update database tables on the Neon branch in `DATABASE_URL` |

## Where things live

| Path | Contents |
|---|---|
| `src/app` | Pages and API routes |
| `src/components` | Shared UI |
| `src/lib` | Shopify, checkout, bag, gifts, storage and content |
| `src/lib/products.ts` | Product names, colours, sizes, photos and size charts |
| `src/lib/content.ts` | Gift tiers, prices and site copy |
| `tests` | Tests, mirroring the `src` folders |
| `db/migrations` | Database tables, applied in name order |
| `public/images` | Photos the site serves |
| `assets` | Original photos, not served |
| `docs` | Changelog, known issues and decisions |

## How we work

- All work happens on `develop`. The only other branch is `main`.
- Every change ships with tests in `tests/`, using `@/` imports.
- Add a line to `docs/CHANGELOG.md` for anything a shopper or the owner would notice.
- Known problems left for later go in `docs/KNOWN-ISSUES.md`.
