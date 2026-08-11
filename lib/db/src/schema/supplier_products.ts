import { pgTable, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { suppliersTable } from "./suppliers";
import { productsTable } from "./products";

export const supplierProductsTable = pgTable("supplier_products", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").notNull().references(() => suppliersTable.id),
  productId: integer("product_id").notNull().references(() => productsTable.id),
  // Pricing fields are stored but never exposed via public API
  costPrice: real("cost_price"),
  listPrice: real("list_price"),
  discountPercent: real("discount_percent"),
  marginPercent: real("margin_percent"),
  leadTimeDays: integer("lead_time_days"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSupplierProductSchema = createInsertSchema(supplierProductsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSupplierProduct = z.infer<typeof insertSupplierProductSchema>;
export type SupplierProduct = typeof supplierProductsTable.$inferSelect;
