import { integer, pgTable, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { productVariantsTable } from "./ProductVariant";
import { usersTable } from "./User";

export const cartItemsTable = pgTable(
  "cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariantsTable.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("cart_items_user_variant_uq").on(t.userId, t.variantId)],
);
