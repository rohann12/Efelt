import { Request, Response } from "express";
import crypto from "crypto";
import path from "path";
import multer from "multer";
import ResponseHandler from "../../handler/ResponseHandler";
import CategoryRepo, { buildTree, descendantIds } from "../../db/repository/CategoryRepo";
import ProductRepo from "../../db/repository/ProductRepo";
import OrderService from "../../service/OrderService";
import StatsService from "../../service/StatsService";
import { env } from "../../config/env";
import HttpError from "../../utils/HttpError";
import {
  adminOrderQuerySchema,
  adminProductQuerySchema,
  categorySchema,
  orderStatusSchema,
  parse,
  productSchema,
} from "../../validation/schemas";

/** The server is started from the backend folder (see package.json scripts). */
export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${IMAGE_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (IMAGE_TYPES[file.mimetype]) cb(null, true);
    else cb(HttpError.badRequest("Only JPG, PNG, WEBP or GIF images are allowed"));
  },
});

export default class AdminController {
  static async stats(_req: Request, res: Response) {
    return ResponseHandler.success(res, "Stats", await StatsService.dashboard());
  }

  // ---------- Categories ----------
  static async categories(_req: Request, res: Response) {
    const rows = await CategoryRepo.all();
    return ResponseHandler.success(res, "Categories", { flat: rows, tree: buildTree(rows) });
  }

  private static async assertValidParent(id: string | null, parentId: string | null) {
    if (!parentId) return;
    const rows = await CategoryRepo.all();
    if (!rows.some((r) => r.id === parentId)) throw HttpError.badRequest("Parent category not found");
    if (id && descendantIds(rows, id).includes(parentId)) {
      throw HttpError.badRequest("A category can't be placed inside itself or its own subcategory");
    }
  }

  static async createCategory(req: Request, res: Response) {
    const data = parse(categorySchema, req.body);
    await AdminController.assertValidParent(null, data.parentId);
    return ResponseHandler.success(res, "Category created", await CategoryRepo.create(data), 201);
  }

  static async updateCategory(req: Request, res: Response) {
    const id = String(req.params.id);
    const data = parse(categorySchema, req.body);
    await AdminController.assertValidParent(id, data.parentId);
    const row = await CategoryRepo.update(id, data);
    if (!row) throw HttpError.notFound("Category not found");
    return ResponseHandler.success(res, "Category updated", row);
  }

  static async deleteCategory(req: Request, res: Response) {
    const ok = await CategoryRepo.remove(String(req.params.id));
    if (!ok) throw HttpError.notFound("Category not found");
    return ResponseHandler.success(res, "Category deleted");
  }

  // ---------- Products ----------
  static async products(req: Request, res: Response) {
    const q = parse(adminProductQuerySchema, req.query);
    const result = await ProductRepo.list({ ...q, activeOnly: false, sort: "newest" });
    return ResponseHandler.success(res, "Products", result);
  }

  static async product(req: Request, res: Response) {
    const product = await ProductRepo.findDetail({ id: String(req.params.id) });
    if (!product) throw HttpError.notFound("Product not found");
    return ResponseHandler.success(res, "Product", product);
  }

  static async createProduct(req: Request, res: Response) {
    const data = parse(productSchema, req.body);
    if (data.categoryId && !(await CategoryRepo.findById(data.categoryId))) {
      throw HttpError.badRequest("Category not found");
    }
    const row = await ProductRepo.create(data);
    return ResponseHandler.success(res, "Product created", await ProductRepo.findDetail({ id: row.id }), 201);
  }

  static async updateProduct(req: Request, res: Response) {
    const id = String(req.params.id);
    const data = parse(productSchema, req.body);
    if (data.categoryId && !(await CategoryRepo.findById(data.categoryId))) {
      throw HttpError.badRequest("Category not found");
    }
    const row = await ProductRepo.update(id, data);
    if (!row) throw HttpError.notFound("Product not found");
    return ResponseHandler.success(res, "Product updated", await ProductRepo.findDetail({ id }));
  }

  static async setProductFlags(req: Request, res: Response) {
    const flags: { isActive?: boolean; isFeatured?: boolean } = {};
    if (typeof req.body?.isActive === "boolean") flags.isActive = req.body.isActive;
    if (typeof req.body?.isFeatured === "boolean") flags.isFeatured = req.body.isFeatured;
    if (!Object.keys(flags).length) throw HttpError.badRequest("Nothing to update");
    const row = await ProductRepo.setFlags(String(req.params.id), flags);
    if (!row) throw HttpError.notFound("Product not found");
    return ResponseHandler.success(res, "Product updated", row);
  }

  static async deleteProduct(req: Request, res: Response) {
    const ok = await ProductRepo.remove(String(req.params.id));
    if (!ok) throw HttpError.notFound("Product not found");
    return ResponseHandler.success(res, "Product deleted");
  }

  // ---------- Orders ----------
  static async orders(req: Request, res: Response) {
    const q = parse(adminOrderQuerySchema, req.query);
    return ResponseHandler.success(res, "Orders", await OrderService.adminList(q));
  }

  static async order(req: Request, res: Response) {
    return ResponseHandler.success(res, "Order", await OrderService.detail(String(req.params.id)));
  }

  static async setOrderStatus(req: Request, res: Response) {
    const { status } = parse(orderStatusSchema, req.body);
    return ResponseHandler.success(res, "Order updated", await OrderService.adminSetStatus(String(req.params.id), status));
  }

  // ---------- Uploads ----------
  static async upload(req: Request, res: Response) {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (!files.length) throw HttpError.badRequest("No images uploaded");
    const urls = files.map((f) => `${env.publicUrl}/uploads/${f.filename}`);
    return ResponseHandler.success(res, "Uploaded", { urls }, 201);
  }
}
