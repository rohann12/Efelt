import { NextFunction, Request, Response } from "express";
import multer from "multer";
import ResponseHandler from "../handler/ResponseHandler";
import HttpError from "../utils/HttpError";

export function notFoundHandler(req: Request, res: Response) {
  ResponseHandler.error(res, HttpError.notFound(`Route ${req.method} ${req.path} not found`), 404);
}

// Express 5 forwards rejected promises from async handlers here.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return ResponseHandler.error(res, err, err.statusCode);
  if (err instanceof multer.MulterError) return ResponseHandler.error(res, err, 400);
  if (err instanceof SyntaxError && "body" in err) {
    return ResponseHandler.error(res, new Error("Invalid JSON body"), 400);
  }
  return ResponseHandler.error(res, err, 500);
}
