import { NextFunction, Request, Response, Router } from "express";
import AuthController from "../controller/AuthController";
import CatalogController from "../controller/CatalogController";
import { AddressController, CartController, OrderController } from "../controller/CustomerController";
import AdminController, { imageUpload } from "../controller/AdminController";
import { requireAdmin, requireAuth } from "../../middleware/auth";
import { rateLimit } from "../../middleware/rateLimit";
import HttpError from "../../utils/HttpError";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Rejects malformed ids before they reach Postgres. */
function uuidParam(_req: Request, _res: Response, next: NextFunction, value: string) {
  next(UUID_RE.test(value) ? undefined : HttpError.notFound());
}

function withUuidParams(router: Router) {
  router.param("id", uuidParam);
  router.param("variantId", uuidParam);
  return router;
}

// ---------- Auth ----------
const auth = Router();
auth.post("/otp/request", rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), AuthController.requestOtp);
auth.post("/otp/verify", rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), AuthController.verifyOtp);
auth.post("/refresh", rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }), requireAuth, AuthController.refresh);
auth.get("/me", requireAuth, AuthController.me);
auth.patch("/me", requireAuth, AuthController.updateMe);

// ---------- Cart ----------
const cart = withUuidParams(Router());
cart.post("/preview", CartController.preview);
cart.use(requireAuth);
cart.get("/", CartController.get);
cart.delete("/", CartController.clear);
cart.post("/items", CartController.add);
cart.patch("/items/:variantId", CartController.setQuantity);
cart.delete("/items/:variantId", CartController.remove);
cart.post("/merge", CartController.merge);

// ---------- Addresses ----------
const addresses = withUuidParams(Router());
addresses.use(requireAuth);
addresses.get("/", AddressController.list);
addresses.post("/", AddressController.create);
addresses.put("/:id", AddressController.update);
addresses.delete("/:id", AddressController.remove);

// ---------- Orders ----------
const orders = withUuidParams(Router());
orders.use(requireAuth);
orders.post("/", OrderController.place);
orders.get("/", OrderController.list);
orders.get("/:id", OrderController.detail);
orders.post("/:id/cancel", OrderController.cancel);

// ---------- Admin ----------
const admin = withUuidParams(Router());
admin.use(requireAuth, requireAdmin);
admin.get("/stats", AdminController.stats);
admin.get("/categories", AdminController.categories);
admin.post("/categories", AdminController.createCategory);
admin.put("/categories/:id", AdminController.updateCategory);
admin.delete("/categories/:id", AdminController.deleteCategory);
admin.get("/products", AdminController.products);
admin.post("/products", AdminController.createProduct);
admin.get("/products/:id", AdminController.product);
admin.put("/products/:id", AdminController.updateProduct);
admin.patch("/products/:id", AdminController.setProductFlags);
admin.delete("/products/:id", AdminController.deleteProduct);
admin.get("/orders", AdminController.orders);
admin.get("/orders/:id", AdminController.order);
admin.patch("/orders/:id/status", AdminController.setOrderStatus);
admin.post("/uploads", imageUpload.array("images", 10), AdminController.upload);

// ---------- Root ----------
const router = Router();
router.get("/config", CatalogController.config);
router.get("/categories", CatalogController.categories);
router.get("/products", CatalogController.products);
router.get("/products/:slug", CatalogController.product);
router.use("/auth", auth);
router.use("/cart", cart);
router.use("/addresses", addresses);
router.use("/orders", orders);
router.use("/admin", admin);

export default router;
