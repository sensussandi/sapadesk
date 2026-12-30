import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

/** True bila DATABASE_URL tersedia. Dipakai untuk pesan error yang jelas, bukan untuk koneksi saat import. */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

/**
 * Inisialisasi koneksi Neon secara malas (lazy) agar proses build tidak
 * membutuhkan DATABASE_URL maupun koneksi jaringan.
 */
export function getDb(): Database {
  if (cachedDb) return cachedDb;

  const url = process.env.DATABASE_URL;
  if (!url || !url.trim()) {
    throw new Error(
      "DATABASE_URL belum diatur. Salin .env.example menjadi .env.local lalu isi connection string Neon PostgreSQL.",
    );
  }

  cachedDb = drizzle(neon(url), { schema });
  return cachedDb;
}

/** Instance Drizzle yang aman diimpor tanpa env; koneksi baru dibuat saat properti diakses. */
export const db = new Proxy({} as Database, {
  get(_target, property, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, property, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };
