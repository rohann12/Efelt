import { and, asc, desc, eq, gt, gte, ilike, inArray, lte, notInArray, or, sql, type SQL } from "drizzle-orm";
import db from "../drizzle";
import { categoriesTable, productsTable, productVariantsTable } from "../schema";
import type { ProductInput } from "../../validation/schemas";
import { uniqueSlug } from "../../utils/slugify";

/** Per-product price range and stock, joined onto product lists. */
const variantStats = db
  .select({
    productId: productVariantsTable.productId,
    minPrice: sql<number>`min(${productVariantsTable.price})::int`.as("min_price"),
    maxPrice: sql<number>`max(${productVariantsTable.price})::int`.as("max_price"),
    compareAtPrice: sql<number | null>`max(${productVariantsTable.compareAtPrice})::int`.as(
      "compare_at_price",
    ),
    totalStock: sql<number>`coalesce(sum(${productVariantsTable.stock}), 0)::int`.as("total_stock"),
    variantCount: sql<number>`count(*)::int`.as("variant_count"),
  })
  .from(productVariantsTable)
  .groupBy(productVariantsTable.productId)
  .as("vs");

const listSelection = {
  id: productsTable.id,
  name: productsTable.name,
  slug: productsTable.slug,
  images: productsTable.images,
  isActive: productsTable.isActive,
  isFeatured: productsTable.isFeatured,
  createdAt: productsTable.createdAt,
  categoryId: productsTable.categoryId,
  categoryName: categoriesTable.name,
  categorySlug: categoriesTable.slug,
  minPrice: variantStats.minPrice,
  maxPrice: variantStats.maxPrice,
  compareAtPrice: variantStats.compareAtPrice,
  totalStock: variantStats.totalStock,
  variantCount: variantStats.variantCount,
};

type ListRow = {
  id: string;
  name: string;
  slug: string;
  images: string[];
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  minPrice: number;
  maxPrice: number;
  compareAtPrice: number | null;
  totalStock: number;
  variantCount: number;
};

function toListItem(row: ListRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    image: row.images[0] ?? null,
    isActive: row.isActive,
    isFeatured: row.isFeatured,
    category: row.categoryId
      ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
      : null,
    minPrice: row.minPrice,
    maxPrice: row.maxPrice,
    compareAtPrice:
      row.compareAtPrice !== null && row.compareAtPrice > row.minPrice ? row.compareAtPrice : null,
    totalStock: row.totalStock,
    inStock: row.totalStock > 0,
    variantCount: row.variantCount,
  };
}

export interface ProductListFilters {
  q?: string;
  categoryIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  featured?: boolean;
  /** Storefront hides inactive products and products in hidden categories. */
  activeOnly: boolean;
  hiddenCategoryIds?: string[];
  sort: "newest" | "price_asc" | "price_desc" | "name";
  page: number;
  limit: number;
}

export default class ProductRepo {
  static async list(f: ProductListFilters) {
    const conds: SQL[] = [];
    if (f.activeOnly) conds.push(eq(productsTable.isActive, true));
    if (f.hiddenCategoryIds?.length) {
      conds.push(
        or(
          sql`${productsTable.categoryId} is null`,
          notInArray(productsTable.categoryId, f.hiddenCategoryIds),
        )!,
      );
    }
    if (f.q) {
      const like = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
      conds.push(or(ilike(productsTable.name, like), ilike(productsTable.description, like))!);
    }
    if (f.categoryIds) conds.push(inArray(productsTable.categoryId, f.categoryIds));
    if (f.minPrice !== undefined) conds.push(gte(variantStats.minPrice, f.minPrice));
    if (f.maxPrice !== undefined) conds.push(lte(variantStats.minPrice, f.maxPrice));
    if (f.inStock) conds.push(gt(variantStats.totalStock, 0));
    if (f.featured) conds.push(eq(productsTable.isFeatured, true));
    const where = conds.length ? and(...conds) : undefined;

    const orderBy = {
      newest: [desc(productsTable.createdAt)],
      price_asc: [asc(variantStats.minPrice), desc(productsTable.createdAt)],
      price_desc: [desc(variantStats.minPrice), desc(productsTable.createdAt)],
      name: [asc(productsTable.name)],
    }[f.sort];

    const [rows, [{ total }]] = await Promise.all([
      db
        .select(listSelection)
        .from(productsTable)
        .innerJoin(variantStats, eq(variantStats.productId, productsTable.id))
        .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
        .where(where)
        .orderBy(...orderBy)
        .limit(f.limit)
        .offset((f.page - 1) * f.limit),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(productsTable)
        .innerJoin(variantStats, eq(variantStats.productId, productsTable.id))
        .where(where),
    ]);

    return {
      items: (rows as ListRow[]).map(toListItem),
      total,
      page: f.page,
      limit: f.limit,
      totalPages: Math.max(1, Math.ceil(total / f.limit)),
    };
  }

  static async findDetail(by: { slug: string } | { id: string }) {
    const [product] = await db
      .select({
        product: productsTable,
        category: {
          id: categoriesTable.id,
          name: categoriesTable.name,
          slug: categoriesTable.slug,
          isActive: categoriesTable.isActive,
        },
      })
      .from(productsTable)
      .leftJoin(categoriesTable, eq(categoriesTable.id, productsTable.categoryId))
      .where("slug" in by ? eq(productsTable.slug, by.slug) : eq(productsTable.id, by.id))
      .limit(1);
    if (!product) return null;

    const variants = await db
      .select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.productId, product.product.id))
      .orderBy(asc(productVariantsTable.sortOrder), asc(productVariantsTable.createdAt));

    return { ...product.product, category: product.category, variants };
  }

  static async slugExists(slug: string) {
    const [row] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.slug, slug))
      .limit(1);
    return Boolean(row);
  }

  static async create(data: ProductInput) {
    const slug = await uniqueSlug(data.name, (s) => this.slugExists(s));
    const { variants, ...product } = data;
    return db.transaction(async (tx) => {
      const [row] = await tx
        .insert(productsTable)
        .values({ ...product, slug })
        .returning();
      await tx.insert(productVariantsTable).values(
        variants.map(({ id: _id, ...v }, i) => ({ ...v, productId: row.id, sortOrder: i })),
      );
      return row;
    });
  }

  /**
   * Updates the product and syncs its variants: rows with an id are updated,
   * rows without one are inserted, and variants missing from the list are deleted
   * (their cart lines go with them; past order lines keep their snapshot).
   */
  static async update(id: string, data: ProductInput) {
    const { variants, ...product } = data;
    return db.transaction(async (tx) => {
      const [row] = await tx
        .update(productsTable)
        .set(product)
        .where(eq(productsTable.id, id))
        .returning();
      if (!row) return null;

      const existing = await tx
        .select({ id: productVariantsTable.id })
        .from(productVariantsTable)
        .where(eq(productVariantsTable.productId, id));
      const existingIds = new Set(existing.map((v) => v.id));
      const keepIds = variants.map((v) => v.id).filter((v): v is string => Boolean(v && existingIds.has(v)));

      const toDelete = [...existingIds].filter((v) => !keepIds.includes(v));
      if (toDelete.length) {
        await tx.delete(productVariantsTable).where(inArray(productVariantsTable.id, toDelete));
      }

      for (const [i, v] of variants.entries()) {
        const { id: variantId, ...values } = v;
        if (variantId && existingIds.has(variantId)) {
          await tx
            .update(productVariantsTable)
            .set({ ...values, sortOrder: i })
            .where(eq(productVariantsTable.id, variantId));
        } else {
          await tx.insert(productVariantsTable).values({ ...values, productId: id, sortOrder: i });
        }
      }
      return row;
    });
  }

  static async setFlags(id: string, flags: { isActive?: boolean; isFeatured?: boolean }) {
    const [row] = await db.update(productsTable).set(flags).where(eq(productsTable.id, id)).returning();
    return row ?? null;
  }

  static async remove(id: string) {
    const rows = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    return rows.length > 0;
  }
}
