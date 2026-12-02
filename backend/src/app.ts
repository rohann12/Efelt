import fs from "fs";
import express, { Request, Response } from "express";
import cors from "cors";
import router from "./api/routes/router";
import { UPLOAD_DIR } from "./api/controller/AdminController";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const app = express();

app.disable("x-powered-by");
// Trust the first proxy (nginx etc.) so req.ip is the real client IP for rate limiting.
app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.corsOrigins.length ? env.corsOrigins : true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true }));

app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "Server is running" });
});

app.use("/api/v1", router);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
