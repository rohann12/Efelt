import { Request, Response } from "express";
import ResponseHandler from "../../handler/ResponseHandler";
import CategoryRepo, { buildTree, descendantIds } from "../../db/repository/CategoryRepo";
import ProductRepo from "../../db/repository/ProductRepo";
import { env } from "../../config/env";
import HttpError from "../../utils/HttpError";
import { parse, productQuerySchema } from "../../validation/schemas";
import type { CategoryRow } from "../../db/schema";

/** Inactive categories hide themselves and everything under them. */
function hiddenIds(rows: CategoryRow[]) {
  const hidden = new Set<string>();
  rows.filter((r) => !r.isActive).forEach((r) => descendantIds(rows, r.id).forEach((id) => hidden.add(id)));
  return hidden;
}

export default class CatalogController {
  static async config(_req: Request, res: Response) {
    return ResponseHandler.success(res, "Store config", {
      currency: env.store.currency,
      shippingFee: env.store.shippingFee,
      freeShippingThreshold: env.store.freeShippingThreshold,
    });
  }

  static async categories(_req: Request, res: Response) {
    const rows = await CategoryRepo.all();
    const hidden = hiddenIds(rows);
    return ResponseHandler.success(res, "Categories", buildTree(rows.filter((r) => !hidden.has(r.id))));
  }

  static async products(req: Request, res: Response) {
    const q = parse(productQuerySchema, req.query);
    const rows = await CategoryRepo.all();
    const hidden = hiddenIds(rows);

    let categoryIds: string[] | undefined;
    let category: CategoryRow | null = null;
    if (q.category) {
      category = rows.find((r) => r.slug === q.category) ?? null;
      if (!category || hidden.has(category.id)) throw HttpError.notFound("Category not found");
      categoryIds = descendantIds(rows, category.id);
    }

    const result = await ProductRepo.list({
      ...q,
      categoryIds,
      activeOnly: true,
      hiddenCategoryIds: [...hidden],
    });
    return ResponseHandler.success(res, "Products", {
      ...result,
      category: category && { id: category.id, name: category.name, slug: category.slug, description: category.description },
    });
  }

  static async product(req: Request, res: Response) {
    const product = await ProductRepo.findDetail({ slug: String(req.params.slug) });
    if (!product || !product.isActive) throw HttpError.notFound("Product not found");
    if (product.category) {
      const hidden = hiddenIds(await CategoryRepo.all());
      if (hidden.has(product.category.id)) throw HttpError.notFound("Product not found");
    }
    return ResponseHandler.success(res, "Product", product);
  }
}
