import { z } from "zod";
import HttpError from "../utils/HttpError";
import { ORDER_STATUSES } from "../db/schema";

/** Parses `data` or throws a 400 with the first readable issue. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue?.path.join(".");
    throw HttpError.badRequest(field ? `${field}: ${issue.message}` : (issue?.message ?? "Invalid input"));
  }
  return result.data;
}

const phone = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number with country code");

const uuid = z.uuid();
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

// ---------- Auth ----------
export const requestOtpSchema = z.object({ phone });
export const verifyOtpSchema = z.object({
  phone,
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z
    .union([z.email("Enter a valid email"), z.literal("")])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

// ---------- Address ----------
export const addressSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(120),
  phone,
  line1: z.string().trim().min(1, "Address is required").max(255),
  line2: optionalText(255),
  city: z.string().trim().min(1, "City is required").max(120),
  state: optionalText(120),
  postalCode: optionalText(20),
  country: z.string().trim().min(1, "Country is required").max(80),
  landmark: optionalText(255),
  isDefault: z.boolean().optional().default(false),
});

// ---------- Catalogue (public) ----------
export const productQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(140).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  inStock: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  sort: z.enum(["newest", "price_asc", "price_desc", "name"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});

// ---------- Cart ----------
const cartLine = z.object({
  variantId: uuid,
  quantity: z.number().int().min(1).max(99),
});
export const addCartItemSchema = cartLine;
export const setCartQuantitySchema = z.object({ quantity: z.number().int().min(0).max(99) });
export const cartItemsSchema = z.object({ items: z.array(cartLine).max(100) });

// ---------- Orders ----------
export const placeOrderSchema = z.object({
  addressId: uuid,
  note: optionalText(500),
});
export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const adminOrderQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// ---------- Admin catalogue ----------
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: optionalText(2000),
  imageUrl: optionalText(2000),
  parentId: uuid.optional().nullable().transform((v) => v ?? null),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const variantSchema = z
  .object({
    id: uuid.optional(),
    name: z.string().trim().min(1, "Variant name is required").max(120),
    sku: optionalText(80),
    price: z.number().int().min(0, "Price cannot be negative"),
    compareAtPrice: z.number().int().min(0).optional().nullable().transform((v) => v ?? null),
    stock: z.number().int().min(0, "Stock cannot be negative"),
  })
  .refine((v) => v.compareAtPrice === null || v.compareAtPrice > v.price, {
    message: "Compare-at price must be higher than the price",
    path: ["compareAtPrice"],
  });

export const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  description: z.string().trim().max(10000).optional().default(""),
  categoryId: uuid.optional().nullable().transform((v) => v ?? null),
  images: z.array(z.string().trim().min(1).max(2000)).max(12).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  variants: z.array(variantSchema).min(1, "Add at least one variant").max(50),
});

export const adminProductQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type ProductInput = z.infer<typeof productSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
