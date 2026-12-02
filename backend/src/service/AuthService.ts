import crypto from "crypto";
import { env } from "../config/env";
import UserRepo, { OtpRepo, toPublicUser } from "../db/repository/UserRepo";
import HttpError from "../utils/HttpError";
import logger from "../utils/logger";
import JwtService from "./JwtService";
import SmsService from "./SmsService";

const OTP_TTL_MS = env.otp.ttlMinutes * 60 * 1000;
/** 0 = no wait between codes. */
const RESEND_COOLDOWN_MS = env.otp.resendSeconds * 1000;
/** 0 = no hourly cap. */
const MAX_SENDS_PER_HOUR = env.otp.maxPerHour;
const MAX_VERIFY_ATTEMPTS = 5;

function hashCode(phone: string, code: string) {
  return crypto.createHmac("sha256", env.otpSecret).update(`${phone}:${code}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export default class AuthService {
  static async requestOtp(phone: string) {
    const latest = await OtpRepo.latestFor(phone);
    if (RESEND_COOLDOWN_MS > 0 && latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_MS) {
      const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
      throw HttpError.tooMany(`Please wait ${wait}s before requesting another code`);
    }
    if (MAX_SENDS_PER_HOUR > 0) {
      const sentLastHour = await OtpRepo.countSince(phone, new Date(Date.now() - 60 * 60 * 1000));
      if (sentLastHour >= MAX_SENDS_PER_HOUR) {
        throw HttpError.tooMany("Too many codes requested. Try again in an hour.");
      }
    }

    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
    await OtpRepo.create(phone, hashCode(phone, code), new Date(Date.now() + OTP_TTL_MS));

    let sent: boolean;
    try {
      sent = await SmsService.send(phone, `Your verification code is ${code}. It expires in ${env.otp.ttlMinutes} minutes.`);
    } catch (err) {
      logger.error(`SMS send failed for ${phone}: ${(err as Error).message}`);
      throw new HttpError(502, "Could not send the SMS. Check the number and try again.");
    }

    OtpRepo.purgeOld().catch(() => undefined);

    return {
      expiresInSeconds: OTP_TTL_MS / 1000,
      resendInSeconds: RESEND_COOLDOWN_MS / 1000,
      // Only when no SMS provider is configured and we're not in production,
      // so the flow can be tested locally.
      ...(!sent && !env.isProduction ? { devCode: code } : {}),
    };
  }

  static async verifyOtp(phone: string, code: string) {
    const otp = await OtpRepo.latestActive(phone);
    if (!otp) throw HttpError.badRequest("This code has expired. Request a new one.");
    if (otp.attempts >= MAX_VERIFY_ATTEMPTS) {
      throw HttpError.tooMany("Too many wrong attempts. Request a new code.");
    }
    if (!safeEqual(otp.codeHash, hashCode(phone, code))) {
      await OtpRepo.incrementAttempts(otp.id);
      const left = MAX_VERIFY_ATTEMPTS - otp.attempts - 1;
      throw HttpError.badRequest(
        left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.` : "Incorrect code. Request a new one.",
      );
    }
    if (!(await OtpRepo.consume(otp.id))) {
      throw HttpError.badRequest("This code was already used. Request a new one.");
    }

    const existing = await UserRepo.findByPhone(phone);
    const user = await UserRepo.upsertOnLogin(phone, env.adminPhones.includes(phone));
    const token = JwtService.sign({ sub: user.id, phone: user.phone, isAdmin: user.isAdmin });

    return {
      token,
      user: toPublicUser(user),
      isNewUser: !existing || !user.name,
    };
  }
}
