import jwt from "jsonwebtoken";
import { env } from "../config/env";

const ISSUER = "felt-api";
const AUDIENCE = "felt-web";
const ALGORITHM = "HS256";

/**
 * Session token claims.
 *
 * `isAdmin` is a hint for the web app (to show the admin link) and is never trusted
 * by the API: `requireAuth` reloads the user from the database on every request, so
 * revoking admin in the database takes effect immediately even for older tokens.
 */
export interface JwtPayload {
  sub: string;
  phone: string;
  isAdmin: boolean;
}

export default class JwtService {
  static sign(payload: JwtPayload) {
    return jwt.sign({ phone: payload.phone, isAdmin: payload.isAdmin }, env.jwtSecret, {
      subject: payload.sub,
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithm: ALGORITHM,
      expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
    });
  }

  static verify(token: string): JwtPayload | null {
    try {
      const decoded = jwt.verify(token, env.jwtSecret, {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: [ALGORITHM],
      });
      if (typeof decoded === "string" || !decoded.sub) return null;
      return {
        sub: decoded.sub,
        phone: String(decoded.phone ?? ""),
        isAdmin: decoded.isAdmin === true,
      };
    } catch {
      return null;
    }
  }
}
