import { index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { productsTable } from "./Product";

/**
 * Every product has at least one variant. A product without options has a single
 * variant called "Default". Price and stock always live on the variant.
 * Money is in minor units (10000 = 100.00).
 */
export const productVariantsTable = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull().default("Default"),
    sku: varchar("sku", { length: 80 }),
    price: integer("price").notNull(),
    /** Optional "was" price shown struck through. */
    compareAtPrice: integer("compare_at_price"),
    stock: integer("stock").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("product_variants_product_idx").on(t.productId)],
);

export type ProductVariantRow = typeof productVariantsTable.$inferSelect;
