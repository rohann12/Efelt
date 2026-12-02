import { NextFunction, Request, Response } from "express";
import UserRepo from "../db/repository/UserRepo";
import JwtService from "../service/JwtService";
import HttpError from "../utils/HttpError";

/**
 * Requires a valid Bearer token and loads the user from the database. Permissions
 * (isAdmin) always come from that row, never from the token's claims.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw HttpError.unauthorized();

  const payload = JwtService.verify(token);
  if (!payload) throw HttpError.unauthorized("Your session has expired. Please log in again.");

  const user = await UserRepo.findById(payload.sub);
  if (!user) throw HttpError.unauthorized("Your session has expired. Please log in again.");

  req.user = { id: user.id, phone: user.phone, isAdmin: user.isAdmin };
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) throw HttpError.forbidden();
  next();
}

/** For handlers behind requireAuth. */
export function currentUser(req: Request) {
  if (!req.user) throw HttpError.unauthorized();
  return req.user;
}
