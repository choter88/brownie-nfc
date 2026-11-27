// Sign-in codes (spec sections 8.1 and 11): 6 digits, 10 minutes, 5 tries, at most 3 per email
// address in 15 minutes. Only a hash of each code is stored.

import { sha256Hex, timingSafeEqual } from "../bytes";

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const CODES_PER_WINDOW = 3;
const WINDOW_MINUTES = 15;
const encoder = new TextEncoder();

/** Lowercased and trimmed, or null when it does not look like an email address. */
export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** Six digits, each of the million codes equally likely. */
function sixDigits(): string {
  // The largest multiple of 1,000,000 below 2^32. Rejecting values above it removes the bias of %.
  const limit = 4_294_000_000;
  let n: number;
  do n = crypto.getRandomValues(new Uint32Array(1))[0];
  while (n >= limit);
  return String(n % 1_000_000).padStart(6, "0");
}

const hashCode = (id: string, code: string) => sha256Hex(`${id}:${code}`);

/**
 * Makes a new code for this address, or returns null if 3 were made in the last 15 minutes.
 * The count and the insert are one statement, so two requests at once cannot both slip under the limit.
 */
export async function createLoginCode(db: D1Database, email: string): Promise<{ id: string; code: string } | null> {
  const now = Date.now();
  const windowStart = now - WINDOW_MINUTES * 60_000;
  const id = crypto.randomUUID();
  const code = sixDigits();

  const [, inserted] = await db.batch([
    // Codes older than the window can never count or work again, so they are cleared out.
    db.prepare("DELETE FROM login_codes WHERE created_at <= ?").bind(windowStart),
    db
      .prepare(
        `INSERT INTO login_codes (id, email, code_hash, created_at, expires_at)
         SELECT ?1, ?2, ?3, ?4, ?5
         WHERE (SELECT count(*) FROM login_codes WHERE email = ?2 AND created_at > ?6) < ?7`,
      )
      .bind(id, email, await hashCode(id, code), now, now + CODE_MINUTES * 60_000, windowStart, CODES_PER_WINDOW),
  ]);
  return inserted.meta.changes === 1 ? { id, code } : null;
}

/** Removes a code that could not be emailed, so it does not count against the limit. */
export async function deleteLoginCode(db: D1Database, id: string): Promise<void> {
  await db.prepare("DELETE FROM login_codes WHERE id = ?").bind(id).run();
}

export type CodeResult = "ok" | "wrong" | "dead";

/**
 * Checks a typed code against the newest code sent to this address.
 * "dead" means there is no usable code: none was sent, it expired, it was used, or it had 5 tries.
 * Each try uses up an attempt before the comparison, so guesses sent at once cannot get extra tries.
 */
export async function checkLoginCode(db: D1Database, email: string, typed: string): Promise<CodeResult> {
  const now = Date.now();
  const row = await db
    .prepare(
      `UPDATE login_codes SET attempts = attempts + 1
       WHERE id = (SELECT id FROM login_codes WHERE email = ?1 ORDER BY created_at DESC, rowid DESC LIMIT 1)
         AND used_at IS NULL AND expires_at > ?2 AND attempts < ?3
       RETURNING id, code_hash, attempts`,
    )
    .bind(email, now, MAX_ATTEMPTS)
    .first<{ id: string; code_hash: string; attempts: number }>();
  if (!row) return "dead";

  const code = typed.replace(/\s/g, "");
  const right =
    /^\d{6}$/.test(code) &&
    timingSafeEqual(encoder.encode(await hashCode(row.id, code)), encoder.encode(row.code_hash));
  if (!right) return row.attempts >= MAX_ATTEMPTS ? "dead" : "wrong";

  const used = await db
    .prepare("UPDATE login_codes SET used_at = ? WHERE id = ? AND used_at IS NULL")
    .bind(now, row.id)
    .run();
  return used.meta.changes === 1 ? "ok" : "dead";
}
