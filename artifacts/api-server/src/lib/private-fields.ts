/**
 * PRIVATE PROCUREMENT DATA BOUNDARY
 * ==================================
 * This module defines Procura's commercially sensitive fields and enforces
 * a strict separation between public product data and private procurement data.
 *
 * RULE: Any route handler that touches the tables or fields listed here MUST:
 *   1. Be guarded by `requireAuth` middleware.
 *   2. Use an explicit column projection (never `db.select().from(table)` without a list)
 *      when joining these tables into a query that might reach a public endpoint.
 *   3. Never include these fields in an OpenAPI schema marked as public.
 *
 * Fields covered:
 *   supplier_products: cost_price, list_price, discount_percent, margin_percent
 *   quote_items:       unit_cost, freight_cost
 *
 * Safe to expose publicly (after requireAuth is stripped from future public routes):
 *   supplier_products: supplier_id, product_id, lead_time_days
 *   quote_items:       quote_id, product_id, quantity, unit_price, notes
 */

import { supplierProductsTable } from "@workspace/db";
import { quoteItemsTable } from "@workspace/db";

/**
 * Column projection for supplier_products that EXCLUDES all private pricing.
 * Use this instead of `db.select().from(supplierProductsTable)` in any context
 * where the result might reach a public response.
 */
export const publicSupplierProductColumns = {
  id: supplierProductsTable.id,
  supplierId: supplierProductsTable.supplierId,
  productId: supplierProductsTable.productId,
  leadTimeDays: supplierProductsTable.leadTimeDays,
  createdAt: supplierProductsTable.createdAt,
  updatedAt: supplierProductsTable.updatedAt,
} as const;

/**
 * Column projection for quote_items that EXCLUDES internal cost fields.
 * Use this if quote item data ever needs to be exposed to non-admin users.
 */
export const publicQuoteItemColumns = {
  id: quoteItemsTable.id,
  quoteId: quoteItemsTable.quoteId,
  productId: quoteItemsTable.productId,
  quantity: quoteItemsTable.quantity,
  unitPrice: quoteItemsTable.unitPrice,
  notes: quoteItemsTable.notes,
  createdAt: quoteItemsTable.createdAt,
  updatedAt: quoteItemsTable.updatedAt,
} as const;

/**
 * The complete admin column projection for quote_items — includes private cost fields.
 * ONLY use this in routes protected by requireAuth.
 */
export const adminQuoteItemColumns = {
  ...publicQuoteItemColumns,
  unitCost: quoteItemsTable.unitCost,
  freightCost: quoteItemsTable.freightCost,
} as const;

/**
 * Names of private procurement fields for documentation and runtime validation.
 * If you ever serialize a DB row to JSON in a route, assert none of these appear
 * unless the route has requireAuth.
 */
export const PRIVATE_SUPPLIER_FIELDS = [
  "costPrice",
  "cost_price",
  "listPrice",
  "list_price",
  "discountPercent",
  "discount_percent",
  "marginPercent",
  "margin_percent",
] as const;

export const PRIVATE_QUOTE_ITEM_FIELDS = [
  "unitCost",
  "unit_cost",
  "freightCost",
  "freight_cost",
] as const;

export type PrivateSupplierField = (typeof PRIVATE_SUPPLIER_FIELDS)[number];
export type PrivateQuoteItemField = (typeof PRIVATE_QUOTE_ITEM_FIELDS)[number];
