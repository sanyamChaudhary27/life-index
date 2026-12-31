import "server-only";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Client, InValue } from "@libsql/client/web";

/**
 * Storage layer with two interchangeable backends:
 *
 * - Local development / self-hosting: better-sqlite3 on `DATABASE_PATH`
 *   (default `./data/app.db`, WAL mode).
 * - Serverless / hosted (e.g. Vercel): any libSQL / Turso database, selected
 *   by setting `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (or `LIBSQL_DATABASE_URL`,
 *   or `DATABASE_URL=libsql://…` + `DATABASE_AUTH_TOKEN`). Those platforms have
 *   ephemeral filesystems, so a remote libSQL database keeps accounts, tracked
 *   snapshots and saved moments durable across invocations.
 *
 * Both backends are wrapped in the same tiny async interface, so every query in
 * the app uses positional `?` parameters and works identically either way.
 */

type SqlArg = string | number | null;

interface SqlStatement {
  sql: string;
  args: SqlArg[];
}

export interface SqlStore {
  get<T>(sql: string, args?: SqlArg[]): Promise<T | undefined>;
  all<T>(sql: string, args?: SqlArg[]): Promise<T[]>;
  run(sql: string, args?: SqlArg[]): Promise<{ changes: number }>;
  batch(statements: SqlStatement[]): Promise<void>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    birth_date TEXT NOT NULL,
    birth_time TEXT,
    time_zone TEXT NOT NULL,
    country_id INTEGER NOT NULL,
    country_name TEXT NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('total','male','female')),
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS rank_snapshots (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    captured_at INTEGER NOT NULL,
    seniority_rank INTEGER NOT NULL,
    older INTEGER NOT NULL,
    younger INTEGER NOT NULL,
    world_population INTEGER NOT NULL,
    PRIMARY KEY (user_id, day)
  )`,
  `CREATE TABLE IF NOT EXISTS saved_moments (
    identifier TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    occasion TEXT NOT NULL,
    note TEXT,
    moment_date TEXT NOT NULL,
    moment_time TEXT NOT NULL,
    instant_utc INTEGER NOT NULL,
    time_zone TEXT NOT NULL,
    country_id INTEGER NOT NULL,
    country_name TEXT NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('total','male','female')),
    age_years REAL NOT NULL,
    variants_json TEXT NOT NULL,
    detail_json TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_saved_moments_user ON saved_moments(user_id, moment_date DESC)`,
];

async function initSchema(store: SqlStore): Promise<void> {
  for (const sql of SCHEMA) await store.run(sql);
  // Migration for databases created before full moment dossiers existed.
  const columns = await store.all<{ name: string }>("PRAGMA table_info(saved_moments)");
  if (!columns.some((c) => c.name === "detail_json")) {
    try {
      await store.run("ALTER TABLE saved_moments ADD COLUMN detail_json TEXT");
    } catch (error) {
      // Another cold start may have added the column between our check and the ALTER.
      if (!/duplicate column name/i.test(String((error as Error).message ?? error))) throw error;
    }
  }
}

function remoteConfig(): { url: string; authToken?: string } | null {
  const url =
    process.env.TURSO_DATABASE_URL ||
    process.env.LIBSQL_DATABASE_URL ||
    (process.env.DATABASE_URL && /^libsql:\/\//i.test(process.env.DATABASE_URL) ? process.env.DATABASE_URL : "");
  if (!url) return null;
  const authToken =
    process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || undefined;
  return { url, authToken };
}

async function createLocalStore(): Promise<SqlStore> {
  // Imported lazily so hosted/serverless deployments that use libSQL never load
  // the native better-sqlite3 binding.
  const { default: Database } = await import("better-sqlite3");
  const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  return {
    async get<T>(sql: string, args: SqlArg[] = []) {
      return db.prepare(sql).get(...args) as T | undefined;
    },
    async all<T>(sql: string, args: SqlArg[] = []) {
      return db.prepare(sql).all(...args) as T[];
    },
    async run(sql: string, args: SqlArg[] = []) {
      const info = db.prepare(sql).run(...args);
      return { changes: info.changes };
    },
    async batch(statements: SqlStatement[]) {
      const tx = db.transaction((items: SqlStatement[]) => {
        for (const item of items) db.prepare(item.sql).run(...item.args);
      });
      tx(statements);
    },
  };
}

async function createRemoteStore(url: string, authToken?: string): Promise<SqlStore> {
  // The /web client talks to libSQL over HTTP only — no native bindings needed,
  // which keeps serverless bundles small and portable.
  const { createClient } = await import("@libsql/client/web");
  const client: Client = createClient({ url, authToken });

  type Row = Record<string, unknown> & ArrayLike<unknown>;

  function toObject<T>(columns: string[], row: Row): T {
    const obj: Record<string, unknown> = {};
    for (let i = 0; i < columns.length; i++) obj[columns[i]] = row[i];
    return obj as T;
  }

  return {
    async get<T>(sql: string, args: SqlArg[] = []) {
      const rs = await client.execute({ sql, args: args as InValue[] });
      return rs.rows[0] ? toObject<T>(rs.columns, rs.rows[0] as unknown as Row) : undefined;
    },
    async all<T>(sql: string, args: SqlArg[] = []) {
      const rs = await client.execute({ sql, args: args as InValue[] });
      return rs.rows.map((row) => toObject<T>(rs.columns, row as unknown as Row));
    },
    async run(sql: string, args: SqlArg[] = []) {
      const rs = await client.execute({ sql, args: args as InValue[] });
      return { changes: Number(rs.rowsAffected ?? 0) };
    },
    async batch(statements: SqlStatement[]) {
      if (statements.length === 0) return;
      await client.batch(
        statements.map((s) => ({ sql: s.sql, args: s.args as InValue[] })),
        "write",
      );
    },
  };
}

const globalForDb = globalThis as unknown as { __lifeIndexStore?: Promise<SqlStore> };

async function getStore(): Promise<SqlStore> {
  if (!globalForDb.__lifeIndexStore) {
    const remote = remoteConfig();
    const ready = (async () => {
      const store = remote ? await createRemoteStore(remote.url, remote.authToken) : await createLocalStore();
      await initSchema(store);
      return store;
    })();
    globalForDb.__lifeIndexStore = ready;
    ready.catch(() => {
      if (globalForDb.__lifeIndexStore === ready) globalForDb.__lifeIndexStore = undefined;
    });
  }
  return globalForDb.__lifeIndexStore;
}

// ---------------------------------------------------------------------------
// Row types
// ---------------------------------------------------------------------------

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  created_at: string;
}

export interface ProfileRow {
  user_id: string;
  birth_date: string;
  birth_time: string | null;
  time_zone: string;
  country_id: number;
  country_name: string;
  sex: "total" | "male" | "female";
  updated_at: string;
}

export interface SnapshotRow {
  user_id: string;
  day: string;
  captured_at: number;
  seniority_rank: number;
  older: number;
  younger: number;
  world_population: number;
}

export interface ProfileInputRow {
  birthDate: string;
  birthTime: string | null;
  timeZone: string;
  countryId: number;
  countryName: string;
  sex: "total" | "male" | "female";
}

// ---------------------------------------------------------------------------
// Users & sessions (used by auth.ts)
// ---------------------------------------------------------------------------

export async function getUserByEmail(email: string): Promise<UserRow | undefined> {
  const store = await getStore();
  return store.get<UserRow>("SELECT * FROM users WHERE email = ?", [email]);
}

export async function getUserById(id: string): Promise<UserRow | undefined> {
  const store = await getStore();
  return store.get<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
}

export async function insertUser(row: UserRow): Promise<void> {
  const store = await getStore();
  await store.run("INSERT INTO users (id, email, password_hash, display_name, created_at) VALUES (?, ?, ?, ?, ?)", [
    row.id,
    row.email,
    row.password_hash,
    row.display_name,
    row.created_at,
  ]);
}

export async function setUserPassword(userId: string, passwordHash: string): Promise<void> {
  const store = await getStore();
  await store.run("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, userId]);
}

export async function setUserDisplayName(userId: string, displayName: string): Promise<void> {
  const store = await getStore();
  await store.run("UPDATE users SET display_name = ? WHERE id = ?", [displayName, userId]);
}

export async function insertSession(tokenHash: string, userId: string, expiresAt: number, createdAt: number): Promise<void> {
  const store = await getStore();
  await store.run("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", [
    tokenHash,
    userId,
    expiresAt,
    createdAt,
  ]);
}

export async function deleteSessionByHash(tokenHash: string): Promise<void> {
  const store = await getStore();
  await store.run("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);
}

export async function deleteExpiredSessions(now: number): Promise<void> {
  const store = await getStore();
  await store.run("DELETE FROM sessions WHERE expires_at < ?", [now]);
}

export async function getUserBySessionToken(tokenHash: string, now: number): Promise<UserRow | undefined> {
  const store = await getStore();
  return store.get<UserRow>(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [tokenHash, now],
  );
}

export async function deleteSessionsForUser(userId: string): Promise<void> {
  const store = await getStore();
  await store.run("DELETE FROM sessions WHERE user_id = ?", [userId]);
}

export async function deleteOtherSessionsForUser(userId: string, keepTokenHash: string): Promise<void> {
  const store = await getStore();
  await store.run("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?", [userId, keepTokenHash]);
}

/** Remove a user and everything stored about them (explicit, so it never relies on FK pragmas). */
export async function deleteUserCascade(userId: string): Promise<void> {
  const store = await getStore();
  await store.batch([
    { sql: "DELETE FROM saved_moments WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM rank_snapshots WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM sessions WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM profiles WHERE user_id = ?", args: [userId] },
    { sql: "DELETE FROM users WHERE id = ?", args: [userId] },
  ]);
}

// ---------------------------------------------------------------------------
// Profiles & tracked snapshots
// ---------------------------------------------------------------------------

export async function getProfile(userId: string): Promise<ProfileRow | undefined> {
  const store = await getStore();
  return store.get<ProfileRow>("SELECT * FROM profiles WHERE user_id = ?", [userId]);
}

export async function upsertProfile(userId: string, input: ProfileInputRow): Promise<ProfileRow> {
  const store = await getStore();
  const existing = await getProfile(userId);
  const nowIso = new Date().toISOString();

  const birthDetailsChanged =
    !!existing &&
    (existing.birth_date !== input.birthDate ||
      (existing.birth_time ?? null) !== (input.birthTime ?? null) ||
      existing.time_zone !== input.timeZone ||
      existing.country_id !== input.countryId ||
      existing.sex !== input.sex);

  const statements: SqlStatement[] = [
    {
      sql: `INSERT INTO profiles (user_id, birth_date, birth_time, time_zone, country_id, country_name, sex, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
              birth_date = excluded.birth_date,
              birth_time = excluded.birth_time,
              time_zone = excluded.time_zone,
              country_id = excluded.country_id,
              country_name = excluded.country_name,
              sex = excluded.sex,
              updated_at = excluded.updated_at`,
      args: [userId, input.birthDate, input.birthTime ?? null, input.timeZone, input.countryId, input.countryName, input.sex, nowIso],
    },
  ];

  // Tracked snapshots and saved moments describe the previous birth details, so
  // start a fresh journey and clear old moments if those details changed.
  if (birthDetailsChanged) {
    statements.push({ sql: "DELETE FROM rank_snapshots WHERE user_id = ?", args: [userId] });
    statements.push({ sql: "DELETE FROM saved_moments WHERE user_id = ?", args: [userId] });
  }
  await store.batch(statements);
  return (await getProfile(userId))!;
}

export async function recordSnapshot(
  userId: string,
  day: string,
  values: { seniorityRank: number; older: number; younger: number; worldPopulation: number },
  capturedAt: number = Date.now(),
): Promise<void> {
  const store = await getStore();
  await store.run(
    `INSERT INTO rank_snapshots (user_id, day, captured_at, seniority_rank, older, younger, world_population)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, day) DO UPDATE SET
       captured_at = excluded.captured_at,
       seniority_rank = excluded.seniority_rank,
       older = excluded.older,
       younger = excluded.younger,
       world_population = excluded.world_population`,
    [
      userId,
      day,
      capturedAt,
      Math.round(values.seniorityRank),
      Math.round(values.older),
      Math.round(values.younger),
      Math.round(values.worldPopulation),
    ],
  );
}

export async function listSnapshots(userId: string, limit = 30): Promise<SnapshotRow[]> {
  const store = await getStore();
  return store.all<SnapshotRow>("SELECT * FROM rank_snapshots WHERE user_id = ? ORDER BY day DESC LIMIT ?", [userId, limit]);
}

// ---------------------------------------------------------------------------
// Saved moments: named snapshots for particular past dates and occasions.
// ---------------------------------------------------------------------------

export interface MomentRow {
  identifier: string;
  user_id: string;
  occasion: string;
  note: string | null;
  moment_date: string;
  moment_time: string;
  instant_utc: number;
  time_zone: string;
  country_id: number;
  country_name: string;
  sex: "total" | "male" | "female";
  age_years: number;
  variants_json: string;
  /** JSON: { snapshot: RankSnapshotData, discoveries: Discovery[] } — all dashboard stats at that instant. */
  detail_json: string | null;
  created_at: string;
}

export interface MomentInputRow {
  occasion: string;
  note: string | null;
  date: string;
  time: string;
  instantUtc: number;
  timeZone: string;
  countryId: number;
  countryName: string;
  sex: "total" | "male" | "female";
  ageYears: number;
  variantsJson: string;
  detailJson: string | null;
}

/** Unambiguous alphabet for human-friendly reference IDs (no 0/O, 1/I/L). */
const MOMENT_ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function randomMomentIdentifier(): string {
  const bytes = crypto.randomBytes(8);
  let chars = "";
  for (let i = 0; i < 8; i++) chars += MOMENT_ID_ALPHABET[bytes[i] % MOMENT_ID_ALPHABET.length];
  return `LM-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function isUniqueConstraintError(error: unknown): boolean {
  const e = error as { code?: string; message?: string };
  return /SQLITE_CONSTRAINT|UNIQUE constraint failed|PRIMARY KEY/i.test(`${e.code ?? ""} ${e.message ?? ""}`);
}

export async function createMoment(userId: string, input: MomentInputRow): Promise<MomentRow> {
  const store = await getStore();
  const createdAt = new Date().toISOString();
  const insertSql = `INSERT INTO saved_moments (identifier, user_id, occasion, note, moment_date, moment_time, instant_utc,
       time_zone, country_id, country_name, sex, age_years, variants_json, detail_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  for (let attempt = 0; attempt < 8; attempt++) {
    const identifier = randomMomentIdentifier();
    try {
      await store.run(insertSql, [
        identifier,
        userId,
        input.occasion,
        input.note ?? null,
        input.date,
        input.time,
        input.instantUtc,
        input.timeZone,
        input.countryId,
        input.countryName,
        input.sex,
        input.ageYears,
        input.variantsJson,
        input.detailJson ?? null,
        createdAt,
      ]);
      return (await store.get<MomentRow>("SELECT * FROM saved_moments WHERE identifier = ?", [identifier]))!;
    } catch (error) {
      if (isUniqueConstraintError(error)) continue;
      throw error;
    }
  }
  throw new Error("Could not allocate a unique moment identifier");
}

export async function listMoments(userId: string, limit = 200): Promise<MomentRow[]> {
  const store = await getStore();
  return store.all<MomentRow>(
    "SELECT * FROM saved_moments WHERE user_id = ? ORDER BY moment_date DESC, created_at DESC LIMIT ?",
    [userId, limit],
  );
}

export async function countMoments(userId: string): Promise<number> {
  const store = await getStore();
  const row = await store.get<{ n: number }>("SELECT COUNT(*) AS n FROM saved_moments WHERE user_id = ?", [userId]);
  return Number(row?.n ?? 0);
}

export async function deleteMoment(userId: string, identifier: string): Promise<boolean> {
  const store = await getStore();
  const info = await store.run("DELETE FROM saved_moments WHERE user_id = ? AND identifier = ?", [userId, identifier]);
  return info.changes > 0;
}
