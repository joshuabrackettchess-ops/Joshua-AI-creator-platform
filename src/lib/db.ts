import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { bootstrapPlatform } from "./bootstrap";
import { seedDemoData } from "./seed";
import type { PersistenceMode } from "./types";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbLocal?: Promise<PGlite>;
};

export function persistenceMode(): PersistenceMode {
  if (databaseUrl !== "") return "postgres";
  if (supabaseUrl !== "" && supabaseServiceRole !== "") return "supabase";
  return "local";
}

export function supabaseConfig() {
  return { url: supabaseUrl, serviceRole: supabaseServiceRole };
}

async function applySqlMigrations(
  exec: (sqlText: string) => Promise<void>,
  query: <T>(sqlText: string, params?: unknown[]) => Promise<T[]>,
) {
  await exec(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set(
    (await query<{ name: string }>("select name from schema_migrations")).map(
      (row) => row.name,
    ),
  );
  const dir = path.join(process.cwd(), "migrations");
  const files = (await readdir(dir).catch(() => []))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files.filter((name) => !done.has(name))) {
    const migration = await readFile(path.join(dir, file), "utf8");
    await exec(migration);
    await query("insert into schema_migrations (name) values ($1)", [file]);
  }
}

async function ensurePostgres(): Promise<pg.Pool> {
  cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
  const pool = cache.dbPool;
  const flag = globalThis as unknown as { pgMigrated?: Promise<void> };
  flag.pgMigrated ??= applySqlMigrations(
    async (sqlText) => {
      await pool.query(sqlText);
    },
    async <T>(sqlText: string, params: unknown[] = []) =>
      (await pool.query(sqlText, params)).rows as T[],
  ).catch((error: unknown) => {
    flag.pgMigrated = undefined;
    throw error;
  });
  await flag.pgMigrated;
  return pool;
}

async function ensureBootstrapped() {
  const boot = globalThis as unknown as { platformBoot?: Promise<void> };
  boot.platformBoot ??= bootstrapPlatform().catch((error: unknown) => {
    boot.platformBoot = undefined;
    throw error;
  });
  await boot.platformBoot;
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await rawSql("select 1");
  await ensureBootstrapped();
  return rawSql<T>(text, params);
}

export async function rawSql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    const pool = await ensurePostgres();
    return (await pool.query(text, params)).rows as T[];
  }

  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

export async function withTransaction<T>(
  fn: (query: typeof sql) => Promise<T>,
): Promise<T> {
  if (databaseUrl !== "") {
    const pool = await ensurePostgres();
    const client = await pool.connect();
    try {
      await client.query("begin");
      const query = (async <R = Record<string, unknown>>(
        text: string,
        params: unknown[] = [],
      ) => (await client.query(text, params)).rows as R[]) as typeof sql;
      const result = await fn(query);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
  }

  cache.dbLocal ??= startLocal();
  const db = await cache.dbLocal;
  return db.transaction(async (tx) => {
    const query = (async <R = Record<string, unknown>>(
      text: string,
      params: unknown[] = [],
    ) => (await tx.query<R>(text, params)).rows) as typeof sql;
    return fn(query);
  });
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite(
    process.env.NODE_ENV === "production" ? "/tmp/business-os-pglite" : ".pglite",
  );
  try {
    await applySqlMigrations(
      async (sqlText) => {
        await db.exec(sqlText);
      },
      async <T>(sqlText: string, params: unknown[] = []) =>
        (await db.query<T>(sqlText, params)).rows,
    );
    await seedDemoData(db);
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    throw error;
  }
}
