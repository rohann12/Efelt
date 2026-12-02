import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

function list(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const port = int("PORT", 4000);
const jwtSecret = required("JWT_SECRET");

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
  port,
  databaseUrl: required("DATABASE_URL"),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "30d",
  otpSecret: process.env.OTP_SECRET || jwtSecret,
  adminPhones: list("ADMIN_PHONES"),
  corsOrigins: list("CORS_ORIGINS"),
  publicUrl: (process.env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/$/, ""),
  store: {
    currency: process.env.STORE_CURRENCY ?? "INR",
    shippingFee: int("SHIPPING_FEE", 10000),
    freeShippingThreshold: int("FREE_SHIPPING_THRESHOLD", 150000),
    lowStockThreshold: int("LOW_STOCK_THRESHOLD", 3),
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID ?? "",
    authToken: process.env.TWILIO_AUTH_TOKEN ?? "",
    fromNumber: process.env.TWILIO_FROM_NUMBER ?? "",
  },
};

export const smsConfigured = Boolean(
  env.twilio.accountSid && env.twilio.authToken && env.twilio.fromNumber,
);
