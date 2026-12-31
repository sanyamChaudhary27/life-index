import "server-only";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {
  deleteExpiredSessions,
  deleteOtherSessionsForUser,
  deleteSessionByHash,
  deleteSessionsForUser,
  deleteUserCascade,
  getUserByEmail,
  getUserById,
  getUserBySessionToken,
  insertSession,
  insertUser,
  setUserDisplayName,
  setUserPassword,
  type UserRow,
} from "./db";

export const SESSION_COOKIE = "life_index_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function toSessionUser(row: UserRow): SessionUser {
  return { id: row.id, email: row.email, displayName: row.display_name, createdAt: row.created_at };
}

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_COOKIES !== "true";
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = Date.now();
  await insertSession(hashToken(token), userId, now + SESSION_TTL_MS, now);
  await deleteExpiredSessions(now);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || token.length < 20) return null;
  const row = await getUserBySessionToken(hashToken(token), Date.now());
  if (!row) return null;
  return toSessionUser(row);
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await deleteSessionByHash(hashToken(token));
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 0,
  });
}

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  return getUserByEmail(email);
}

export async function findUserById(id: string): Promise<UserRow | undefined> {
  return getUserById(id);
}

export async function createUser(email: string, password: string, displayName: string): Promise<UserRow> {
  const row: UserRow = {
    id: crypto.randomUUID(),
    email,
    password_hash: hashPassword(password),
    display_name: displayName,
    created_at: new Date().toISOString(),
  };
  await insertUser(row);
  return (await getUserById(row.id))!;
}

export async function updatePassword(userId: string, newPassword: string): Promise<void> {
  await setUserPassword(userId, hashPassword(newPassword));
}

export async function deleteAllSessionsForUser(userId: string): Promise<void> {
  await deleteSessionsForUser(userId);
}

/** Revoke every other session for a user, keeping the one that made the request. */
export async function deleteOtherSessions(userId: string): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) {
    await deleteAllSessionsForUser(userId);
    return;
  }
  await deleteOtherSessionsForUser(userId, hashToken(token));
}

export async function deleteUser(userId: string): Promise<void> {
  await deleteUserCascade(userId);
}

export async function updateDisplayName(userId: string, displayName: string): Promise<void> {
  await setUserDisplayName(userId, displayName);
}
