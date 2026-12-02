import { and, desc, eq, ne } from "drizzle-orm";
import db from "../drizzle";
import { addressesTable } from "../schema";
import type { AddressInput } from "../../validation/schemas";

export default class AddressRepo {
  static list(userId: string) {
    return db
      .select()
      .from(addressesTable)
      .where(eq(addressesTable.userId, userId))
      .orderBy(desc(addressesTable.isDefault), desc(addressesTable.createdAt));
  }

  static async findOwned(userId: string, id: string) {
    const [row] = await db
      .select()
      .from(addressesTable)
      .where(and(eq(addressesTable.id, id), eq(addressesTable.userId, userId)))
      .limit(1);
    return row ?? null;
  }

  static async create(userId: string, data: AddressInput) {
    return db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: addressesTable.id })
        .from(addressesTable)
        .where(eq(addressesTable.userId, userId))
        .limit(1);
      // The first address is always the default.
      const isDefault = data.isDefault || existing.length === 0;
      const [row] = await tx
        .insert(addressesTable)
        .values({ ...data, userId, isDefault })
        .returning();
      if (isDefault) {
        await tx
          .update(addressesTable)
          .set({ isDefault: false })
          .where(and(eq(addressesTable.userId, userId), ne(addressesTable.id, row.id)));
      }
      return row;
    });
  }

  static async update(userId: string, id: string, data: AddressInput) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .update(addressesTable)
        .set(data)
        .where(and(eq(addressesTable.id, id), eq(addressesTable.userId, userId)))
        .returning();
      if (row?.isDefault) {
        await tx
          .update(addressesTable)
          .set({ isDefault: false })
          .where(and(eq(addressesTable.userId, userId), ne(addressesTable.id, id)));
      }
      return row ?? null;
    });
  }

  static async remove(userId: string, id: string) {
    const rows = await db
      .delete(addressesTable)
      .where(and(eq(addressesTable.id, id), eq(addressesTable.userId, userId)))
      .returning({ id: addressesTable.id });
    return rows.length > 0;
  }
}
