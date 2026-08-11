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
- **OpenAPI spec patch**: Orval v8 emits `z.int()` and `z.email()` which don't exist in zod v4. After codegen, the generated `lib/api-zod/src/generated/api.ts` must be patched with sed: `sed -i 's/zod\.int()/zod.number().int()/g'` and `sed -i 's/zod\.email()/zod.string().email()/g'`. Do this after every codegen run.

## Product

**Public homepage** at `/` — positions Procura ESS with full-page hero, product category sections (Residential ESS, C&I ESS, Hybrid Inverters, Solar PV, VPP), how-it-works process, installer network CTA.

**RFQ flow** at `/rfq` — 15-field procurement request form. On submission creates an RFQ record with status "New" and unique RFQ number. Confirmation at `/rfq/success`.

**Admin area** at `/admin/*` — Clerk-protected dashboard with RFQ pipeline stats, recent activity feed, and CRUD management for RFQs, Manufacturers, Products, Installers, and Suppliers.

## User preferences

_Populate as needed._

## Gotchas

- **After every codegen run**, patch the generated zod file: `sed -i 's/zod\.int()/zod.number().int()/g' lib/api-zod/src/generated/api.ts && sed -i 's/zod\.email()/zod.string().email()/g' lib/api-zod/src/generated/api.ts`
- **Do not expose supplier pricing** — `supplier_products.cost_price`, `discount_percent`, `margin_percent` and `quote_items.unit_cost` are internal. Never add them to the public OpenAPI spec.
- **Clerk proxy middleware** must be mounted BEFORE `cors()` and `express.json()` in app.ts (it streams raw bytes).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for Clerk customization and troubleshooting
