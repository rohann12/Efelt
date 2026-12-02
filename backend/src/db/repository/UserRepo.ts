import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import db from "../drizzle";
import { otpCodesTable, usersTable, type UserRow } from "../schema";

export function toPublicUser(user: UserRow) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
  };
}

export default class UserRepo {
  static async findById(id: string) {
    const [row] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
    return row ?? null;
  }

  static async findByPhone(phone: string) {
    const [row] = await db.select().from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    return row ?? null;
  }

  /**
   * Creates the user on first login. The database's is_admin is the source of truth:
   * a phone listed in ADMIN_PHONES is promoted to admin, but logging in never removes
   * admin. To revoke it, set is_admin = false (and drop the number from ADMIN_PHONES).
   */
  static async upsertOnLogin(phone: string, grantAdmin: boolean) {
    const [row] = await db
      .insert(usersTable)
      .values({ phone, isAdmin: grantAdmin })
      .onConflictDoUpdate({
        target: usersTable.phone,
        set: { isAdmin: grantAdmin ? sql`true` : sql`${usersTable.isAdmin}` },
      })
      .returning();
    return row;
  }

  static async updateProfile(id: string, data: { name: string; email: string | null }) {
    const [row] = await db.update(usersTable).set(data).where(eq(usersTable.id, id)).returning();
    return row ?? null;
  }
}

export class OtpRepo {
  static async create(phone: string, codeHash: string, expiresAt: Date) {
    await db.insert(otpCodesTable).values({ phone, codeHash, expiresAt });
  }

  static async latestFor(phone: string) {
    const [row] = await db
      .select()
      .from(otpCodesTable)
      .where(eq(otpCodesTable.phone, phone))
      .orderBy(desc(otpCodesTable.createdAt))
      .limit(1);
    return row ?? null;
  }

  static async countSince(phone: string, since: Date) {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(otpCodesTable)
      .where(and(eq(otpCodesTable.phone, phone), gt(otpCodesTable.createdAt, since)));
    return row?.count ?? 0;
  }

  static async latestActive(phone: string) {
    const [row] = await db
      .select()
      .from(otpCodesTable)
      .where(
        and(
          eq(otpCodesTable.phone, phone),
          isNull(otpCodesTable.consumedAt),
          gt(otpCodesTable.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(otpCodesTable.createdAt))
      .limit(1);
    return row ?? null;
  }

  static async incrementAttempts(id: string) {
    await db
      .update(otpCodesTable)
      .set({ attempts: sql`${otpCodesTable.attempts} + 1` })
      .where(eq(otpCodesTable.id, id));
  }

  /** Marks the code used; returns false if another request already used it. */
  static async consume(id: string) {
    const rows = await db
      .update(otpCodesTable)
      .set({ consumedAt: new Date() })
      .where(and(eq(otpCodesTable.id, id), isNull(otpCodesTable.consumedAt)))
      .returning({ id: otpCodesTable.id });
    return rows.length > 0;
  }

  /** Housekeeping: drop codes older than a day. */
  static async purgeOld() {
    await db.delete(otpCodesTable).where(sql`${otpCodesTable.createdAt} < now() - interval '1 day'`);
  }
}
