import app from "./app";
import { env, smsConfigured } from "./config/env";
import { checkDatabase } from "./db/drizzle";
import logger from "./utils/logger";

app.listen(env.port, async () => {
  logger.info(`API listening on http://localhost:${env.port}/api/v1`);
  if (!smsConfigured) {
    logger.warn("Twilio is not configured: OTP codes will be printed here instead of sent by SMS.");
  }
  if (!env.adminPhones.length) {
    logger.warn("ADMIN_PHONES is empty: nobody can open the admin dashboard yet.");
  }
  await checkDatabase();
});
