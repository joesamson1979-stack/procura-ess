---
name: Private procurement data boundary
description: Supplier pricing and quote item cost fields have a strict access boundary enforced by explicit column projections and requireAuth middleware.
---

## Private fields

**supplier_products table:** `cost_price`, `list_price`, `discount_percent`, `margin_percent`
**quote_items table:** `unit_cost`, `freight_cost`

These fields represent Procura's acquisition cost and commercial margins — never expose in any public endpoint.

## Enforcement layers

1. **Route auth:** All routes touching these tables use `requireAuth` middleware.
2. **Column projection:** `artifacts/api-server/src/lib/private-fields.ts` exports:
   - `publicSupplierProductColumns` — strips all pricing
   - `publicQuoteItemColumns` — strips unitCost, freightCost
   - `adminQuoteItemColumns` — includes private fields (admin-only routes only)
3. **OpenAPI spec:** No public schema includes these field names.
4. **No public routes** exist for `supplier_products` or quote items in V1.

## Rule for future routes

When adding any route that joins `supplier_products` or `quote_items`:
- If the route is public: use the `public*Columns` projections — never `db.select().from(table)` without explicit columns
- If the route is admin-only: add `requireAuth`, then use `admin*Columns` projections freely
- Never add `unit_cost`, `freight_cost`, `cost_price`, `list_price`, `discount_percent`, `margin_percent` to any OpenAPI schema that doesn't have `security: - clerkAuth: []`

**Why:** These are commercially sensitive procurement margins. Accidental exposure in a public API response would reveal Procura's supplier relationships and pricing to customers or competitors.
