// Tap passes (spec section 5.7): short-lived proof, held in a cookie, that this browser
// arrived by a fresh, valid tap on one particular tag.

import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { randomToken, sha256Hex } from "../bytes";
import { setAppCookie } from "../cookies";
import type { AppEnv } from "../env";

const COOKIE = "tap";

export type TapPass = { tag_uid: string; counter: number; created_at: number; expires_at: number };

export async function issueTapPass(c: Context<AppEnv>, tagUid: string, counter: number): Promise<void> {
  const token = randomToken();
  const minutes = Number(c.env.TAP_PASS_MINUTES) || 30;
  const now = Date.now();

  await c.env.DB.batch([
    // Expired passes are useless, so each new pass clears them out.
    // ponytail: scans the whole table, which stays tiny because passes last 30 minutes.
    c.env.DB.prepare("DELETE FROM tap_passes WHERE expires_at <= ?").bind(now),
    c.env.DB.prepare(
      "INSERT INTO tap_passes (token_hash, tag_uid, counter, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(await sha256Hex(token), tagUid, counter, now, now + minutes * 60_000),
  ]);

  setAppCookie(c, COOKIE, token, minutes * 60);
}

/** The unexpired pass this request carries for this tag, or null. */
export async function readTapPass(c: Context<AppEnv>, tagUid: string): Promise<TapPass | null> {
  const token = getCookie(c, COOKIE);
  if (!token) return null;
  return c.env.DB.prepare(
    "SELECT tag_uid, counter, created_at, expires_at FROM tap_passes WHERE token_hash = ? AND tag_uid = ? AND expires_at > ?",
  )
    .bind(await sha256Hex(token), tagUid, Date.now())
    .first<TapPass>();
}
