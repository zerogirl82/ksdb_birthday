// Persistent key-value storage backed by Postgres (Vercel Postgres / Neon).
//
// Why this exists: this app used to save data to local JSON files
// (data/employees.json, data/admin.json). That works on a normal always-on
// server, but NOT on Vercel — Vercel runs API code as short-lived serverless
// functions with a throwaway filesystem, so anything written to disk is lost
// almost immediately. This module replaces the file read/write calls with
// reads/writes to a real database so data actually survives between requests.
//
// Setup required in the Vercel dashboard (one time):
//   Project -> Storage tab -> Create Database -> Postgres (Neon) -> Connect.
// That automatically sets the POSTGRES_URL (or DATABASE_URL) environment
// variable for this project — nothing to copy/paste by hand.
//
// The table is created automatically on first use, so no manual SQL step
// is required either.

import { Pool } from 'pg';

let pool: Pool | null = null;

function getPool(): Pool {
  if (pool) return pool;

  const connectionString =
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING;

  if (!connectionString) {
    throw new Error(
      'Postgres 연결 정보(POSTGRES_URL)가 없습니다. Vercel 프로젝트의 Storage 탭에서 Postgres 데이터베이스를 연결해주세요.'
    );
  }

  pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=') ? undefined : { rejectUnauthorized: false },
  });
  return pool;
}

let tableReadyPromise: Promise<void> | null = null;

async function ensureTable(): Promise<void> {
  if (!tableReadyPromise) {
    tableReadyPromise = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS kv_store (
           key TEXT PRIMARY KEY,
           value JSONB NOT NULL,
           updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
         )`
      )
      .then(() => undefined)
      .catch((err) => {
        // Allow retrying on the next call instead of caching a failed promise forever.
        tableReadyPromise = null;
        throw err;
      });
  }
  return tableReadyPromise;
}

/** Reads a JSON value by key. If missing, seeds it with `fallback` and returns that. */
export async function readValue<T>(key: string, fallback: T): Promise<T> {
  await ensureTable();
  const result = await getPool().query('SELECT value FROM kv_store WHERE key = $1', [key]);
  if (result.rows.length === 0) {
    await writeValue(key, fallback);
    return fallback;
  }
  return result.rows[0].value as T;
}

/** Writes (creates or replaces) a JSON value by key. */
export async function writeValue<T>(key: string, value: T): Promise<void> {
  await ensureTable();
  await getPool().query(
    `INSERT INTO kv_store (key, value, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)]
  );
}
