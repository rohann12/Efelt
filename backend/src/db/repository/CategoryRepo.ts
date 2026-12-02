import { asc, eq } from "drizzle-orm";
import db from "../drizzle";
import { categoriesTable, type CategoryRow } from "../schema";
import type { CategoryInput } from "../../validation/schemas";
import { uniqueSlug } from "../../utils/slugify";

export interface CategoryNode extends CategoryRow {
  children: CategoryNode[];
}

export function buildTree(rows: CategoryRow[]): CategoryNode[] {
  const byId = new Map<string, CategoryNode>();
  rows.forEach((r) => byId.set(r.id, { ...r, children: [] }));
  const roots: CategoryNode[] = [];
  byId.forEach((node) => {
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  return roots;
}

/** The category plus every category beneath it. */
export function descendantIds(rows: CategoryRow[], rootId: string): string[] {
  const ids = [rootId];
  for (let i = 0; i < ids.length; i++) {
    rows.filter((r) => r.parentId === ids[i]).forEach((r) => ids.push(r.id));
  }
  return ids;
}

export default class CategoryRepo {
  static all() {
    return db
      .select()
      .from(categoriesTable)
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name));
  }

  static async findById(id: string) {
    const [row] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id)).limit(1);
    return row ?? null;
  }

  static async findBySlug(slug: string) {
    const [row] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.slug, slug))
      .limit(1);
    return row ?? null;
  }

  static async create(data: CategoryInput) {
    const slug = await uniqueSlug(data.name, async (s) => Boolean(await this.findBySlug(s)));
    const [row] = await db
      .insert(categoriesTable)
      .values({ ...data, slug })
      .returning();
    return row;
  }

  static async update(id: string, data: CategoryInput) {
    const [row] = await db
      .update(categoriesTable)
      .set(data)
      .where(eq(categoriesTable.id, id))
      .returning();
    return row ?? null;
  }

  static async remove(id: string) {
    const rows = await db
      .delete(categoriesTable)
      .where(eq(categoriesTable.id, id))
      .returning({ id: categoriesTable.id });
    return rows.length > 0;
  }
}
