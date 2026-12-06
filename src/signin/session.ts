// Sessions (spec section 8.1): a cookie named sid that lasts 90 days and is renewed on use.
// Only a hash of the cookie token is stored.

import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { randomToken, sha256Hex } from "../bytes";
import { clearAppCookie, setAppCookie } from "../cookies";
import type { AppEnv } from "../env";

const COOKIE = "sid";
const DAY = 86_400_000;
const SESSION_DAYS = 90;

/** The signed-in person. providerId is the provider they work for, or null. */
export type SignedIn = { personId: string; email: string; name: string | null; providerId: string | null };

/** The person with this address, created on first sign-in. */
export async function findOrCreatePerson(db: D1Database, email: string): Promise<{ id: string; name: string | null }> {
  await db
    .prepare("INSERT INTO people (id, email, created_at) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING")
    .bind(crypto.randomUUID(), email, Date.now())
    .run();
  return (await db.prepare("SELECT id, name FROM people WHERE email = ?").bind(email).first<{ id: string; name: string | null }>())!;
}

/** Stores a new session and returns its token. Tests use this directly to sign someone in. */
export async function createSession(db: D1Database, personId: string): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await db.batch([
    // Expired sessions are useless, so each new one clears them out.
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    db
      .prepare("INSERT INTO sessions (token_hash, person_id, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), personId, now, now, now + SESSION_DAYS * DAY),
  ]);
  return token;
}

/**
 * Signs this browser in. It first ends every older session of this person, so a lost phone stops
 * working once its owner signs in on another, and ends whatever session this browser held before.
 */
export async function startSession(c: Context<AppEnv>, personId: string): Promise<void> {
  // ponytail: one signed-in browser per person. If pilot techs work from two devices, keep the newest few instead.
  const previous = getCookie(c, COOKIE);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM sessions WHERE person_id = ?").bind(personId),
    c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(previous ? await sha256Hex(previous) : ""),
  ]);
  setAppCookie(c, COOKIE, await createSession(c.env.DB, personId), SESSION_DAYS * 86_400);
}

/**
 * Signs this browser in and leaves the person's other sessions alone. Only demo sign-in uses it
 * (demo spec section 18), so switching the phone's role never signs the laptop out.
 */
export async function addSession(c: Context<AppEnv>, personId: string): Promise<void> {
  const previous = getCookie(c, COOKIE);
  if (previous) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(previous)).run();
  setAppCookie(c, COOKIE, await createSession(c.env.DB, personId), SESSION_DAYS * 86_400);
}

/** The small print on every signed-in page (demo spec section 18), so one glance says whose device this is. */
export function roleLine(role: string | null, providerName: string | null): string {
  if (!role) return "Homeowner";
  return `${role === "tech" ? "Tech" : "Office"}, ${providerName}`;
}

/** The signed-in person for this request, or null. Renews the 90 days at most once a day, so most requests write nothing. */
export async function signedIn(c: Context<AppEnv>): Promise<SignedIn | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  const hash = await sha256Hex(token);
  const now = Date.now();

  const row = await c.env.DB.prepare(
    `SELECT p.id AS personId, p.email, p.name, m.provider_id AS providerId, s.last_seen_at,
            m.role, pr.name AS providerName
     FROM sessions s
     JOIN people p ON p.id = s.person_id
     LEFT JOIN provider_members m ON m.person_id = p.id
     LEFT JOIN providers pr ON pr.id = m.provider_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(hash, now)
    .first<SignedIn & { last_seen_at: number; role: string | null; providerName: string | null }>();
  if (!row) return null;

  if (now - row.last_seen_at > DAY) {
    await c.env.DB.prepare("UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?")
      .bind(now, now + SESSION_DAYS * DAY, hash)
      .run();
    setAppCookie(c, COOKIE, token, SESSION_DAYS * 86_400);
  }
  const { last_seen_at: _, role, providerName, ...person } = row;
  c.set("who", roleLine(role, providerName));
  return person;
}

export async function endSession(c: Context<AppEnv>): Promise<void> {
  const token = getCookie(c, COOKIE);
  if (token) await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  clearAppCookie(c, COOKIE);
}
