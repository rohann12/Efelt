import { Request, Response } from "express";
import ResponseHandler from "../../handler/ResponseHandler";
import UserRepo, { toPublicUser } from "../../db/repository/UserRepo";
import AuthService from "../../service/AuthService";
import JwtService from "../../service/JwtService";
import { currentUser } from "../../middleware/auth";
import HttpError from "../../utils/HttpError";
import { parse, requestOtpSchema, updateProfileSchema, verifyOtpSchema } from "../../validation/schemas";

export default class AuthController {
  static async requestOtp(req: Request, res: Response) {
    const { phone } = parse(requestOtpSchema, req.body);
    const data = await AuthService.requestOtp(phone);
    return ResponseHandler.success(res, "Verification code sent", data);
  }

  static async verifyOtp(req: Request, res: Response) {
    const { phone, code } = parse(verifyOtpSchema, req.body);
    const data = await AuthService.verifyOtp(phone, code);
    return ResponseHandler.success(res, "Logged in", data);
  }

  static async me(req: Request, res: Response) {
    const user = await UserRepo.findById(currentUser(req).id);
    if (!user) throw HttpError.unauthorized();
    return ResponseHandler.success(res, "Profile", toPublicUser(user));
  }

  /**
   * Re-reads the user from the database and issues a fresh token, so role changes
   * (e.g. being made admin) reach the web app without logging out and in again.
   */
  static async refresh(req: Request, res: Response) {
    const user = await UserRepo.findById(currentUser(req).id);
    if (!user) throw HttpError.unauthorized();
    const token = JwtService.sign({ sub: user.id, phone: user.phone, isAdmin: user.isAdmin });
    return ResponseHandler.success(res, "Session refreshed", { token, user: toPublicUser(user) });
  }

  static async updateMe(req: Request, res: Response) {
    const data = parse(updateProfileSchema, req.body);
    const user = await UserRepo.updateProfile(currentUser(req).id, data);
    if (!user) throw HttpError.unauthorized();
    return ResponseHandler.success(res, "Profile updated", toPublicUser(user));
  }
}
