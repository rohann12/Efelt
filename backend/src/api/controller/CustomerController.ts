import { Request, Response } from "express";
import ResponseHandler from "../../handler/ResponseHandler";
import AddressRepo from "../../db/repository/AddressRepo";
import CartService from "../../service/CartService";
import OrderService from "../../service/OrderService";
import { currentUser } from "../../middleware/auth";
import HttpError from "../../utils/HttpError";
import {
  addCartItemSchema,
  addressSchema,
  cartItemsSchema,
  parse,
  placeOrderSchema,
  setCartQuantitySchema,
} from "../../validation/schemas";

export class CartController {
  /** Public: prices a guest cart kept in the browser. */
  static async preview(req: Request, res: Response) {
    const { items } = parse(cartItemsSchema, req.body);
    return ResponseHandler.success(res, "Cart", await CartService.preview(items));
  }

  static async get(req: Request, res: Response) {
    return ResponseHandler.success(res, "Cart", await CartService.get(currentUser(req).id));
  }

  static async add(req: Request, res: Response) {
    const line = parse(addCartItemSchema, req.body);
    return ResponseHandler.success(res, "Added to cart", await CartService.add(currentUser(req).id, line));
  }

  static async setQuantity(req: Request, res: Response) {
    const { quantity } = parse(setCartQuantitySchema, req.body);
    const cart = await CartService.setQuantity(currentUser(req).id, String(req.params.variantId), quantity);
    return ResponseHandler.success(res, "Cart updated", cart);
  }

  static async remove(req: Request, res: Response) {
    const cart = await CartService.remove(currentUser(req).id, String(req.params.variantId));
    return ResponseHandler.success(res, "Removed from cart", cart);
  }

  static async clear(req: Request, res: Response) {
    return ResponseHandler.success(res, "Cart cleared", await CartService.clear(currentUser(req).id));
  }

  static async merge(req: Request, res: Response) {
    const { items } = parse(cartItemsSchema, req.body);
    return ResponseHandler.success(res, "Cart merged", await CartService.merge(currentUser(req).id, items));
  }
}

export class AddressController {
  static async list(req: Request, res: Response) {
    return ResponseHandler.success(res, "Addresses", await AddressRepo.list(currentUser(req).id));
  }

  static async create(req: Request, res: Response) {
    const data = parse(addressSchema, req.body);
    return ResponseHandler.success(res, "Address saved", await AddressRepo.create(currentUser(req).id, data), 201);
  }

  static async update(req: Request, res: Response) {
    const data = parse(addressSchema, req.body);
    const row = await AddressRepo.update(currentUser(req).id, String(req.params.id), data);
    if (!row) throw HttpError.notFound("Address not found");
    return ResponseHandler.success(res, "Address updated", row);
  }

  static async remove(req: Request, res: Response) {
    const ok = await AddressRepo.remove(currentUser(req).id, String(req.params.id));
    if (!ok) throw HttpError.notFound("Address not found");
    return ResponseHandler.success(res, "Address deleted");
  }
}

export class OrderController {
  static async place(req: Request, res: Response) {
    const { addressId, note } = parse(placeOrderSchema, req.body);
    const order = await OrderService.place(currentUser(req).id, addressId, note);
    return ResponseHandler.success(res, "Order placed", order, 201);
  }

  static async list(req: Request, res: Response) {
    return ResponseHandler.success(res, "Orders", await OrderService.listForUser(currentUser(req).id));
  }

  static async detail(req: Request, res: Response) {
    const user = currentUser(req);
    return ResponseHandler.success(res, "Order", await OrderService.detail(String(req.params.id), user.id));
  }

  static async cancel(req: Request, res: Response) {
    const user = currentUser(req);
    await OrderService.cancelByCustomer(user.id, String(req.params.id));
    return ResponseHandler.success(res, "Order cancelled", await OrderService.detail(String(req.params.id), user.id));
  }
}
