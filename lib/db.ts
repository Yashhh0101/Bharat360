import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import path from "node:path";

async function connect() {
  if (process.env.DATABASE_URL) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 8,
    });
    return {
      query: async (sql: string, params: unknown[]) =>
        (await pool.query(sql, params)).rows,
      transaction: async (fn: (q: Query) => Promise<void>) => {
        const conn = await pool.connect();
        try {
          await conn.query("BEGIN");
          await fn(async (s, p) => (await conn.query(s, p)).rows);
          await conn.query("COMMIT");
        } catch (e) {
          await conn.query("ROLLBACK");
          throw e;
        } finally {
          conn.release();
        }
      },
      close: () => pool.end(),
    };
  }
  const db = new PGlite({
    dataDir: path.resolve(process.env.PGLITE_DIR || ".bharat-db"),
    extensions: { postgis },
  });
  await db.waitReady;
  return {
    query: async (s: string, p: unknown[]) => (await db.query(s, p)).rows,
    transaction: (fn: (q: Query) => Promise<void>) =>
      db.transaction((tx) =>
        fn(async (s, p) => (await tx.query(s, p)).rows as never),
      ),
    close: () => db.close(),
  };
}
type Query = <T = unknown>(sql: string, params?: unknown[]) => Promise<T[]>;
const shared = globalThis as typeof globalThis & {
  bharatDB?: ReturnType<typeof connect>;
};
export const getDB = () => (shared.bharatDB ??= connect());
export const query: Query = async (s, p = []) =>
  (await (await getDB()).query(s, p)) as never;
