// Invites (spec section 8.4): one-time links a homeowner uses to claim a home. A link holds a
// random 32-byte token, and only the token's hash is stored.

import { randomToken, sha256Hex } from "../bytes";

const DAY = 86_400_000;
export const INVITE_DAYS = 14;

/** An invite with what its pages need to know about the home and the provider that looks after it. */
export type Invite = {
  token_hash: string;
  place_id: string;
  sent_to_email: string | null;
  expires_at: number;
  claimed_by_person_id: string | null;
  place_label: string | null;
  owner_person_id: string | null;
  created_by_provider_id: string;
  provider_name: string;
  provider_logo: string | null;
  provider_email: string;
  /** The kinds of system at the home, oldest first, such as ["Furnace", "Air conditioner"]. */
  kinds: string[];
  /** The newest system at the home, where the handoff page leads on to. */
  newest_thing_id: string | null;
};

/** Makes a new invite for a home and cancels any earlier unused one. Returns the token for its link. */
export async function createInvite(db: D1Database, placeId: string, personId: string): Promise<string> {
  const token = randomToken();
  const now = Date.now();
  await db.batch([
    db.prepare("DELETE FROM invites WHERE place_id = ? AND claimed_at IS NULL").bind(placeId),
    db
      .prepare("INSERT INTO invites (token_hash, place_id, created_by_person_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(await sha256Hex(token), placeId, personId, now, now + INVITE_DAYS * DAY),
  ]);
  return token;
}

/** The invite this link's token belongs to, or null. A cancelled invite is gone, so it reads as null too. */
export async function findInvite(db: D1Database, token: string): Promise<Invite | null> {
  if (!/^[0-9A-F]{64}$/.test(token)) return null;
  const row = await db
    .prepare(
      `SELECT i.token_hash, i.place_id, i.sent_to_email, i.expires_at, i.claimed_by_person_id,
         pl.label AS place_label, pl.owner_person_id, pl.created_by_provider_id,
         pr.name AS provider_name, pr.logo AS provider_logo, pr.contact_email AS provider_email,
         (SELECT json_group_array(name) FROM
           (SELECT k.name FROM things t JOIN kinds k ON k.id = t.kind_id WHERE t.place_id = pl.id ORDER BY t.created_at, t.rowid)) AS kinds,
         (SELECT id FROM things WHERE place_id = pl.id ORDER BY created_at DESC, rowid DESC LIMIT 1) AS newest_thing_id
       FROM invites i
       JOIN places pl ON pl.id = i.place_id
       JOIN providers pr ON pr.id = pl.created_by_provider_id
       WHERE i.token_hash = ?`,
    )
    .bind(await sha256Hex(token))
    .first<Omit<Invite, "kinds"> & { kinds: string }>();
  return row ? { ...row, kinds: JSON.parse(row.kinds) } : null;
}

/** Why an invite can no longer be used, or null when it can. */
export function inviteProblem(invite: Invite): "used" | "expired" | null {
  if (invite.claimed_by_person_id !== null || invite.owner_person_id !== null) return "used";
  return invite.expires_at <= Date.now() ? "expired" : null;
}

/**
 * Makes this person the owner of the invite's home (spec section 8.4, step 3). Both changes happen
 * together, and only for an unused, unexpired invite to a home nobody owns, so two people pressing
 * at once cannot both succeed. True when this person is now the owner.
 */
export async function claimInvite(db: D1Database, invite: Invite, personId: string): Promise<boolean> {
  const now = Date.now();
  const [claimed] = await db.batch([
    db
      .prepare(
        `UPDATE invites SET claimed_by_person_id = ?1, claimed_at = ?2
         WHERE token_hash = ?3 AND claimed_at IS NULL AND expires_at > ?2
           AND (SELECT owner_person_id FROM places WHERE id = invites.place_id) IS NULL`,
      )
      .bind(personId, now, invite.token_hash),
    db
      .prepare(
        `UPDATE places SET owner_person_id = ?1, claimed_at = ?2
         WHERE id = ?3 AND owner_person_id IS NULL
           AND EXISTS (SELECT 1 FROM invites WHERE token_hash = ?4 AND claimed_by_person_id = ?1 AND claimed_at = ?2)`,
      )
      .bind(personId, now, invite.place_id, invite.token_hash),
  ]);
  return claimed.meta.changes === 1;
}

/** Records where an invite was emailed, for the handoff page. */
export async function markInviteSent(db: D1Database, tokenHash: string, email: string): Promise<void> {
  await db.prepare("UPDATE invites SET sent_to_email = ? WHERE token_hash = ?").bind(email, tokenHash).run();
}

/** "a smart tag on your furnace", or "smart tags on your furnace and air conditioner". */
export function tagsOnYour(kinds: string[]): string {
  // "Other" is a kind's name, not a word anyone uses for their equipment.
  const names = [...new Set(kinds.map((kind) => (kind === "Other" ? "equipment" : kind.toLowerCase())))];
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "equipment");
  return kinds.length > 1 ? `smart tags on your ${list}` : `a smart tag on your ${list}`;
}

/** The gift wording on the handoff page and in the invite email (spec section 8.2, step 8). */
export function giftWording(kinds: string[]): string {
  const one = kinds.length <= 1;
  return `We put ${tagsOnYour(kinds)}. Tap ${one ? "it" : "one"} any time to see its history, warranty and when it's due. ${one ? "It's" : "They're"} yours, free, even if you ever switch companies.`;
}
