import { and, eq, inArray, sql } from "drizzle-orm";
import db, { type Executor } from "../db/drizzle";
import { cartItemsTable, categoriesTable, productsTable, productVariantsTable } from "../db/schema";
import { env } from "../config/env";
import HttpError from "../utils/HttpError";

export interface CartLineInput {
  variantId: string;
  quantity: number;
}

export interface CartLine {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  image: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
  lineTotal: number;
  /** False when the product was hidden or there isn't enough stock. */
  available: boolean;
  issue: string | null;
}

export function shippingFor(subtotal: number) {
  if (subtotal === 0) return 0;
  return subtotal >= env.store.freeShippingThreshold ? 0 : env.store.shippingFee;
}

/** Loads current price/stock for the given lines. Unknown variants are dropped. */
export async function resolveLines(lines: CartLineInput[], ex: Executor = db): Promise<CartLine[]> {
  if (lines.length === 0) return [];
  const ids = [...new Set(lines.map((l) => l.variantId))];
  const rows = await ex
    .select({
      variantId: productVariantsTable.id,
      variantName: productVariantsTable.name,
      price: productVariantsTable.price,
      compareAtPrice: productVariantsTable.compareAtPrice,
      stock: productVariantsTable.stock,
      productId: productsTable.id,
      productName: productsTable.name,
      productSlug: productsTable.slug,
      images: productsTable.images,
      productActive: productsTable.isActive,
      categoryActive: categoriesTable.isActive,
    })
    .from(productVariantsTable)
    .innerJoin(productsTable, eq(productsTable.id, productVariantsTable.productId))
    .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
    .where(inArray(productVariantsTable.id, ids));
  const byId = new Map(rows.map((r) => [r.variantId, r]));

  const out: CartLine[] = [];
  for (const line of lines) {
    const r = byId.get(line.variantId);
    if (!r) continue;
    const visible = r.productActive && r.categoryActive !== false;
    let issue: string | null = null;
    if (!visible) issue = "No longer available";
    else if (r.stock <= 0) issue = "Out of stock";
    else if (r.stock < line.quantity) issue = `Only ${r.stock} left`;
    out.push({
      variantId: r.variantId,
      productId: r.productId,
      productName: r.productName,
      productSlug: r.productSlug,
      variantName: r.variantName,
      image: r.images[0] ?? null,
      unitPrice: r.price,
      compareAtPrice: r.compareAtPrice,
      quantity: line.quantity,
      stock: r.stock,
      lineTotal: r.price * line.quantity,
      available: issue === null,
      issue,
    });
  }
  return out;
}

export function summarize(lines: CartLine[]) {
  const subtotal = lines.filter((l) => l.available).reduce((s, l) => s + l.lineTotal, 0);
  const shippingFee = shippingFor(subtotal);
  return {
    lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    currency: env.store.currency,
    freeShippingThreshold: env.store.freeShippingThreshold,
    hasIssues: lines.some((l) => !l.available),
  };
}

export default class CartService {
  static async userLines(userId: string, ex: Executor = db) {
    const items = await ex
      .select({ variantId: cartItemsTable.variantId, quantity: cartItemsTable.quantity })
      .from(cartItemsTable)
      .where(eq(cartItemsTable.userId, userId))
      .orderBy(cartItemsTable.createdAt);
    return resolveLines(items, ex);
  }

  static async get(userId: string) {
    return summarize(await this.userLines(userId));
  }

  static async preview(items: CartLineInput[]) {
    return summarize(await resolveLines(items));
  }

  private static async stockOf(variantId: string) {
    const [line] = await resolveLines([{ variantId, quantity: 1 }]);
    if (!line) throw HttpError.notFound("This item no longer exists");
    if (line.issue === "No longer available") throw HttpError.badRequest("This item is no longer available");
    return line.stock;
  }

  /** Adds to the existing quantity, capped at available stock. */
  static async add(userId: string, { variantId, quantity }: CartLineInput) {
    const stock = await this.stockOf(variantId);
    if (stock <= 0) throw HttpError.badRequest("This item is out of stock");
    await db
      .insert(cartItemsTable)
      .values({ userId, variantId, quantity: Math.min(quantity, stock) })
      .onConflictDoUpdate({
        target: [cartItemsTable.userId, cartItemsTable.variantId],
        set: {
          quantity: sql`least(${cartItemsTable.quantity} + excluded.quantity, ${stock}, 99)`,
        },
      });
    return this.get(userId);
  }

  static async setQuantity(userId: string, variantId: string, quantity: number) {
    if (quantity <= 0) return this.remove(userId, variantId);
    const stock = await this.stockOf(variantId);
    await db
      .update(cartItemsTable)
      .set({ quantity: Math.max(1, Math.min(quantity, stock)) })
      .where(and(eq(cartItemsTable.userId, userId), eq(cartItemsTable.variantId, variantId)));
    return this.get(userId);
  }

  static async remove(userId: string, variantId: string) {
    await db
      .delete(cartItemsTable)
      .where(and(eq(cartItemsTable.userId, userId), eq(cartItemsTable.variantId, variantId)));
    return this.get(userId);
  }

  static async clear(userId: string) {
    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, userId));
    return this.get(userId);
  }

  /** Folds a guest (browser) cart into the user's cart after login. */
  static async merge(userId: string, items: CartLineInput[]) {
    const lines = await resolveLines(items);
    for (const line of lines) {
      if (line.stock <= 0 || line.issue === "No longer available") continue;
      await db
        .insert(cartItemsTable)
        .values({ userId, variantId: line.variantId, quantity: Math.min(line.quantity, line.stock) })
        .onConflictDoUpdate({
          target: [cartItemsTable.userId, cartItemsTable.variantId],
          set: {
            quantity: sql`least(${cartItemsTable.quantity} + excluded.quantity, ${line.stock}, 99)`,
          },
        });
    }
    return this.get(userId);
  }
}
