import { NextFunction, Request, Response } from "express";
import HttpError from "../utils/HttpError";

/**
 * Small in-memory fixed-window limiter keyed by IP. Good enough for a single
 * server; use Redis or a proxy-level limiter if you run several instances.
 */
export function rateLimit({ windowMs, max }: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 10_000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      return next();
    }
    entry.count++;
    if (entry.count > max) throw HttpError.tooMany("Too many requests. Please slow down.");
    next();
  };
}
