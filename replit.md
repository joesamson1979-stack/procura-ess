# Procura ESS

A Finnish B2B energy-storage sourcing and procurement platform. Helps installers and commercial customers across Finland source battery storage, hybrid inverters, and energy technology. Features a professional public homepage, Clerk-authenticated admin area, and a full RFQ submission workflow.

## Run & Operate

- `pnpm --filter @workspace/procura-ess run dev` — run the frontend (port assigned by workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — provisioned by Clerk

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind v4 + shadcn/ui + wouter + TanStack Query
- API: Express 5 + Clerk Express middleware
- Auth: Replit-managed Clerk (provisioned via setupClerkWhitelabelAuth)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec in lib/api-spec/openapi.yaml)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for API contracts
- `lib/db/src/schema/` — Drizzle table definitions (8 tables)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/auth.ts` — requireAuth middleware using Clerk
- `artifacts/procura-ess/src/` — React frontend (pages, components)

## Database Tables

| Table | Purpose |
|---|---|
| manufacturers | Battery/inverter brand catalog |
| products | SKU catalog linked to manufacturers |
| suppliers | Supplier directory (admin-only, pricing private) |
| supplier_products | Supplier ↔ product pricing (admin-only, never exposed via public API) |
| installers | Installer network directory |
| rfqs | Customer RFQ submissions with status tracking |
| quotes | Admin-generated quotes against RFQs |
| quote_items | Line items on a quote (product + qty + internal pricing) |

**Privacy rule:** supplier pricing, discounts, margins in `supplier_products` and `quote_items` are NEVER returned in public API responses.

## Architecture decisions

- **Clerk auth via proxy**: Clerk middleware runs on the shared Express API server. Frontend uses `publishableKeyFromHost` from `@clerk/react/internal` to resolve the publishable key per hostname, so the same build works across dev and prod.
- **RFQ number generation**: Sequential per calendar year in format `RFQ-YYYY-NNNN`, generated at insert time using a COUNT query scoped to the year.
- **Supplier data is admin-only**: All `/suppliers` routes require auth; the public API has no supplier pricing exposure by design.
- **OpenAPI spec patch**: Orval v8 emits the top-level helpers `z.int()`, `z.email()` and `z.url()`, which were only added in zod 4. This workspace is on zod 3.25.76 (the `zod` catalog entry in `pnpm-workspace.yaml`), where the same constraints are spelled `z.number().int()`, `z.string().email()` and `z.string().url()`. All three substitutions are applied automatically by `lib/api-spec/scripts/patch-zod-helpers.mjs`, which `pnpm --filter @workspace/api-spec run codegen` runs after orval; there is nothing to do by hand. The script runs *after* orval's prettier pass on purpose — patching earlier lets prettier rewrap the longer calls, and the generated file then no longer matches the one in git.

## Product

**Public homepage** at `/` — positions Procura ESS with full-page hero, product category sections (Residential ESS, C&I ESS, Hybrid Inverters, Solar PV, VPP), how-it-works process, installer network CTA.

**RFQ flow** at `/rfq` — 15-field procurement request form. On submission creates an RFQ record with status "New" and unique RFQ number. Confirmation at `/rfq/success`.

**Admin area** at `/admin/*` — Clerk-protected dashboard with RFQ pipeline stats, recent activity feed, and CRUD management for RFQs, Manufacturers, Products, Installers, and Suppliers.

## User preferences

_Populate as needed._

## Gotchas

- **Codegen is `pnpm --filter @workspace/api-spec run codegen` and nothing else.** It runs orval, then rewrites all three zod-4-only helpers (`zod.int()` → `zod.number().int()`, `zod.email()` → `zod.string().email()`, `zod.url()` → `zod.string().url()`), then typechecks. Running `orval` on its own skips the rewrite and leaves 79 `TS2339` errors`
- **Do not expose supplier pricing** — `supplier_products.cost_price`, `discount_percent`, `margin_percent` and `quote_items.unit_cost` are internal. Never add them to the public OpenAPI spec.
- **Clerk proxy middleware** must be mounted BEFORE `cors()` and `express.json()` in app.ts (it streams raw bytes).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for Clerk customization and troubleshooting
