import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, count, eq, gt, lt } from "drizzle-orm";
import { hash, verify } from "@node-rs/argon2";
import { getDb, schema } from "./db";

const SESSION_COOKIE = "blog_admin_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Failed logins allowed per window, per client IP and across all clients. */
const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_GLOBAL = 50;

export const MIN_PASSWORD_LENGTH = 12;

/**
 * Secure cookies are dropped by browsers on plain http (except localhost in
 * some browsers). Only disable for local development over http.
 */
const secureCookie = process.env.COOKIE_SECURE !== "false";

// @node-rs/argon2 defaults to argon2id (m=19 MiB, t=2, p=1 — the OWASP baseline).
export const hashPassword = (password: string) => hash(password);

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export type User = { id: number; username: string };

export async function createSession(userId: number): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const db = getDb();
  db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, Date.now())).run();
  db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt }).run();

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secureCookie,
    sameSite: "strict",
    path: "/",
    expires: new Date(expiresAt),
  });
}

/** The signed-in user for this request, or null. Memoised per request. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = getDb()
    .select({ id: schema.users.id, username: schema.users.username })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, Date.now())))
    .get();
  return row ?? null;
});

/**
 * Guard for every admin page, layout and server action. Layouts are not
 * re-rendered on client navigation and server actions are public POST
 * endpoints, so each of them must call this itself.
 */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) getDb().delete(schema.sessions).where(eq(schema.sessions.id, sha256(token))).run();
  jar.delete(SESSION_COOKIE);
}

/**
 * Client IP as seen by the nearest proxy. With TRUST_PROXY=true the last
 * X-Forwarded-For entry is used — the one nginx appended, which a client
 * cannot forge. Without a proxy every client shares one bucket, which still
 * caps guessing via the global limit.
 */
export async function clientIp(): Promise<string> {
  if (process.env.TRUST_PROXY !== "true") return "direct";
  const forwarded = (await headers()).get("x-forwarded-for");
  return forwarded?.split(",").pop()?.trim() || "unknown";
}

export function isRateLimited(ip: string): boolean {
  const since = Date.now() - RATE_WINDOW_MS;
  const db = getDb();
  db.delete(schema.loginAttempts).where(lt(schema.loginAttempts.createdAt, since)).run();
  const [{ perIp }] = db
    .select({ perIp: count() })
    .from(schema.loginAttempts)
    .where(and(eq(schema.loginAttempts.ip, ip), gt(schema.loginAttempts.createdAt, since)))
    .all();
  const [{ total }] = db
    .select({ total: count() })
    .from(schema.loginAttempts)
    .where(gt(schema.loginAttempts.createdAt, since))
    .all();
  return perIp >= MAX_FAILS_PER_IP || total >= MAX_FAILS_GLOBAL;
}

export function recordFailedLogin(ip: string): void {
  getDb().insert(schema.loginAttempts).values({ ip, createdAt: Date.now() }).run();
}

/** Checks credentials in constant-ish time: a missing user still costs one hash. */
const dummyHash = hash("not-a-real-password");

export async function checkCredentials(username: string, password: string): Promise<User | null> {
  const user = getDb().select().from(schema.users).where(eq(schema.users.username, username)).get();
  const ok = await verify(user?.passwordHash ?? (await dummyHash), password);
  return ok && user ? { id: user.id, username: user.username } : null;
}

export function hasUsers(): boolean {
  const [{ n }] = getDb().select({ n: count() }).from(schema.users).all();
  return n > 0;
}

/**
 * The setup wizard is reachable by anyone until the first account exists.
 * To keep a stranger from claiming a fresh instance, it requires a token:
 * SETUP_TOKEN from the environment, or a random one printed to the server log.
 */
const globalForSetup = globalThis as unknown as { __setupToken?: string };

export function setupToken(): string {
  if (process.env.SETUP_TOKEN) return process.env.SETUP_TOKEN;
  if (!globalForSetup.__setupToken) {
    globalForSetup.__setupToken = crypto.randomBytes(12).toString("base64url");
    console.log(`\n  Setup token (needed once to create the admin account): ${globalForSetup.__setupToken}\n`);
  }
  return globalForSetup.__setupToken;
}

export function tokensMatch(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}
