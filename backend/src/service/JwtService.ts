import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface JwtPayload {
  sub: string;
  phone: string;
}

export default class JwtService {
  static sign(payload: JwtPayload) {
    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
    });
  }

  static verify(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      if (typeof decoded === "string" || !decoded.sub) return null;
      return { sub: decoded.sub, phone: String(decoded.phone ?? "") };
    } catch {
      return null;
    }
  }
}
