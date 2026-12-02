import twilio from "twilio";
import { env, smsConfigured } from "../config/env";
import logger from "../utils/logger";

const client = smsConfigured ? twilio(env.twilio.accountSid, env.twilio.authToken) : null;

export default class SmsService {
  /** Returns true when an SMS was actually sent; false when running in console mode. */
  static async send(to: string, body: string): Promise<boolean> {
    if (!client) {
      logger.warn(`[SMS console mode] to ${to}: ${body}`);
      return false;
    }
    await client.messages.create({ to, from: env.twilio.fromNumber, body });
    return true;
  }
}
