import { Response } from "express";
import logger from "../utils/logger";

interface IResponse {
  success: boolean;
  message: string;
  data?: unknown;
}

export default class ResponseHandler {
  public static success(res: Response, message: string, data: unknown = null, statusCode = 200) {
    const response: IResponse = { success: true, message, data };
    return res.status(statusCode).json(response);
  }

  public static error(res: Response, error: unknown, statusCode = 500) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    if (statusCode >= 500) {
      logger.error(`${message} | Status Code: ${statusCode}`);
      if (error instanceof Error && error.stack) logger.error(error.stack);
    }
    return res.status(statusCode).json({
      success: false,
      message: statusCode >= 500 ? "Something went wrong. Please try again." : message,
    });
  }
}
