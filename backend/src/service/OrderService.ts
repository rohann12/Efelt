import crypto from "crypto";
import { and, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import db, { type Executor } from "../db/drizzle";
import {
  addressesTable,
  cartItemsTable,
  orderItemsTable,
  ordersTable,
  productVariantsTable,
  usersTable,
  type OrderStatus,
  type ShippingAddressSnapshot,
} from "../db/schema";
import { env } from "../config/env";
import HttpError from "../utils/HttpError";
import CartService, { shippingFor } from "./CartService";

/** Which statuses each status may move to (admin). */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function orderNumber() {
  const d = new Date();
  const ymd = `${d.getFullYear() % 100}`.padStart(2, "0") +
    `${d.getMonth() + 1}`.padStart(2, "0") +
    `${d.getDate()}`.padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `FLT-${ymd}-${rand}`;
}

async function restock(ex: Executor, orderId: string) {
  const items = await ex
    .select({ variantId: orderItemsTable.variantId, quantity: orderItemsTable.quantity })
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, orderId));
  for (const item of items) {
    if (!item.variantId) continue;
    await ex
      .update(productVariantsTable)
      .set({ stock: sql`${productVariantsTable.stock} + ${item.quantity}` })
      .where(eq(productVariantsTable.id, item.variantId));
  }
}

export default class OrderService {
  /**
   * Turns the user's server cart into an order. Prices are read from the DB, and
   * stock is decremented with a conditional UPDATE so two buyers can't both take
   * the last item.
   */
  static async place(userId: string, addressId: string, note: string | null) {
    return db.transaction(async (tx) => {
      const [address] = await tx
        .select()
        .from(addressesTable)
        .where(and(eq(addressesTable.id, addressId), eq(addressesTable.userId, userId)))
        .limit(1);
      if (!address) throw HttpError.badRequest("Choose a delivery address");

      const lines = await CartService.userLines(userId, tx);
      if (lines.length === 0) throw HttpError.badRequest("Your cart is empty");
      const problem = lines.find((l) => !l.available);
      if (problem) {
        throw HttpError.conflict(`${problem.productName} (${problem.variantName}): ${problem.issue}`);
      }

      for (const line of lines) {
        const updated = await tx
          .update(productVariantsTable)
          .set({ stock: sql`${productVariantsTable.stock} - ${line.quantity}` })
          .where(
            and(
              eq(productVariantsTable.id, line.variantId),
              sql`${productVariantsTable.stock} >= ${line.quantity}`,
            ),
          )
          .returning({ id: productVariantsTable.id });
        if (updated.length === 0) {
          throw HttpError.conflict(`${line.productName} just sold out. Please update your cart.`);
        }
      }

      const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
      const shippingFee = shippingFor(subtotal);
      const shippingAddress: ShippingAddressSnapshot = {
        fullName: address.fullName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
        landmark: address.landmark,
      };

      const [order] = await tx
        .insert(ordersTable)
        .values({
          orderNumber: orderNumber(),
          userId,
          subtotal,
          shippingFee,
          total: subtotal + shippingFee,
          currency: env.store.currency,
          shippingAddress,
          note,
        })
        .returning();

      await tx.insert(orderItemsTable).values(
        lines.map((l) => ({
          orderId: order.id,
          productId: l.productId,
          variantId: l.variantId,
          productName: l.productName,
          variantName: l.variantName,
          imageUrl: l.image,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
      );

      await tx.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
      return order;
    });
  }

  static async listForUser(userId: string) {
    const orders = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.userId, userId))
      .orderBy(desc(ordersTable.createdAt));
    return this.withItems(orders);
  }

  private static async withItems<T extends { id: string }>(orders: T[]) {
    if (orders.length === 0) return [];
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(inArray(orderItemsTable.orderId, orders.map((o) => o.id)));
    return orders.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) }));
  }

  /** Pass userId to restrict to that customer's own orders. */
  static async detail(orderId: string, userId?: string) {
    const conds = [eq(ordersTable.id, orderId)];
    if (userId) conds.push(eq(ordersTable.userId, userId));
    const [row] = await db
      .select({
        order: ordersTable,
        customer: { id: usersTable.id, name: usersTable.name, phone: usersTable.phone, email: usersTable.email },
      })
      .from(ordersTable)
      .innerJoin(usersTable, eq(usersTable.id, ordersTable.userId))
      .where(and(...conds))
      .limit(1);
    if (!row) throw HttpError.notFound("Order not found");
    const [withItems] = await this.withItems([row.order]);
    return { ...withItems, customer: row.customer };
  }

  static async cancelByCustomer(userId: string, orderId: string) {
    return db.transaction(async (tx) => {
      const [order] = await tx
        .update(ordersTable)
        .set({ status: "cancelled" })
        .where(
          and(eq(ordersTable.id, orderId), eq(ordersTable.userId, userId), eq(ordersTable.status, "pending")),
        )
        .returning();
      if (!order) throw HttpError.badRequest("Only pending orders can be cancelled");
      await restock(tx, order.id);
      return order;
    });
  }

  static async adminList(f: { status?: OrderStatus; q?: string; page: number; limit: number }) {
    const conds: SQL[] = [];
    if (f.status) conds.push(eq(ordersTable.status, f.status));
    if (f.q) {
      const like = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
      conds.push(
        or(ilike(ordersTable.orderNumber, like), ilike(usersTable.phone, like), ilike(usersTable.name, like))!,
      );
    }
    const where = conds.length ? and(...conds) : undefined;
    const [rows, [{ total }]] = await Promise.all([
      db
        .select({
          id: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          status: ordersTable.status,
          total: ordersTable.total,
          currency: ordersTable.currency,
          createdAt: ordersTable.createdAt,
          customerName: usersTable.name,
          customerPhone: usersTable.phone,
          itemCount: sql<number>`(select coalesce(sum(${orderItemsTable.quantity}), 0)::int from ${orderItemsTable} where ${orderItemsTable.orderId} = ${ordersTable.id})`,
        })
        .from(ordersTable)
        .innerJoin(usersTable, eq(usersTable.id, ordersTable.userId))
        .where(where)
        .orderBy(desc(ordersTable.createdAt))
        .limit(f.limit)
        .offset((f.page - 1) * f.limit),
      db
        .select({ total: count() })
        .from(ordersTable)
        .innerJoin(usersTable, eq(usersTable.id, ordersTable.userId))
        .where(where),
    ]);
    return { items: rows, total, page: f.page, limit: f.limit, totalPages: Math.max(1, Math.ceil(total / f.limit)) };
  }

  static async adminSetStatus(orderId: string, next: OrderStatus) {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select({ status: ordersTable.status })
        .from(ordersTable)
        .where(eq(ordersTable.id, orderId))
        .for("update")
        .limit(1);
      if (!order) throw HttpError.notFound("Order not found");
      if (order.status === next) return;
      if (!TRANSITIONS[order.status].includes(next)) {
        throw HttpError.badRequest(`Can't move an order from ${order.status} to ${next}`);
      }
      await tx
        .update(ordersTable)
        .set({
          status: next,
          // Cash on delivery is collected when the parcel is delivered.
          ...(next === "delivered" ? { paymentStatus: "paid" as const } : {}),
        })
        .where(eq(ordersTable.id, orderId));
      if (next === "cancelled") await restock(tx, orderId);
    });
    return this.detail(orderId);
  }
}
