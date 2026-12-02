import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../config/env";
import logger from "../utils/logger";

export const pool = new Pool({ connectionString: env.databaseUrl });

export const db = drizzle({ client: pool });

export type DB = typeof db;
/** Either the root db or a transaction handle. */
export type Executor = DB | Parameters<Parameters<DB["transaction"]>[0]>[0];

export async function checkDatabase() {
  try {
    await pool.query("SELECT 1");
    logger.info("Connected to the database");
  } catch (err) {
    logger.error(`Failed to connect to the database: ${(err as Error).message}`);
  }
}

export default db;
