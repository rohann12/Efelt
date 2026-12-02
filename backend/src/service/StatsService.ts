import { and, asc, count, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import db from "../db/drizzle";
import { orderItemsTable, ordersTable, productsTable, productVariantsTable, usersTable } from "../db/schema";
import { env } from "../config/env";

function startOfDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

async function revenueSince(since: Date) {
  const [row] = await db
    .select({
      revenue: sql<number>`coalesce(sum(${ordersTable.total}), 0)::int`,
      orders: count(),
    })
    .from(ordersTable)
    .where(and(gte(ordersTable.createdAt, since), ne(ordersTable.status, "cancelled")));
  return row;
}

export default class StatsService {
  static async dashboard() {
    const now = new Date();
    const today = startOfDay(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [todayStats, monthStats, [pending], [customers], [products], lowStock, topProducts] =
      await Promise.all([
        revenueSince(today),
        revenueSince(monthStart),
        db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending")),
        db.select({ count: count() }).from(usersTable).where(eq(usersTable.isAdmin, false)),
        db.select({ count: count() }).from(productsTable).where(eq(productsTable.isActive, true)),
        db
          .select({
            variantId: productVariantsTable.id,
            variantName: productVariantsTable.name,
            stock: productVariantsTable.stock,
            productId: productsTable.id,
            productName: productsTable.name,
          })
          .from(productVariantsTable)
          .innerJoin(productsTable, eq(productsTable.id, productVariantsTable.productId))
          .where(
            and(
              eq(productsTable.isActive, true),
              lte(productVariantsTable.stock, env.store.lowStockThreshold),
            ),
          )
          .orderBy(asc(productVariantsTable.stock))
          .limit(10),
        db
          .select({
            productId: orderItemsTable.productId,
            productName: orderItemsTable.productName,
            quantity: sql<number>`sum(${orderItemsTable.quantity})::int`,
            revenue: sql<number>`sum(${orderItemsTable.lineTotal})::int`,
          })
          .from(orderItemsTable)
          .innerJoin(ordersTable, eq(ordersTable.id, orderItemsTable.orderId))
          .where(and(gte(ordersTable.createdAt, thirtyDaysAgo), ne(ordersTable.status, "cancelled")))
          .groupBy(orderItemsTable.productId, orderItemsTable.productName)
          .orderBy(desc(sql`sum(${orderItemsTable.quantity})`))
          .limit(5),
      ]);

    return {
      currency: env.store.currency,
      today: todayStats,
      month: monthStats,
      pendingOrders: pending.count,
      customers: customers.count,
      activeProducts: products.count,
      lowStockThreshold: env.store.lowStockThreshold,
      lowStock,
      topProducts,
    };
  }
}
