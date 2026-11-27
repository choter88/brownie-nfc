// The tag registry: which tags exist, which key scheme each uses, and the last counter accepted.

export type Tag = {
  uid: string;
  key_version: number;
  source: "simulated" | "hand" | "factory";
  status: "blank" | "active" | "retired";
  last_counter: number;
  thing_id: string | null;
  created_at: number;
};

export async function getTag(db: D1Database, uid: string): Promise<Tag | null> {
  return db.prepare("SELECT * FROM tags WHERE uid = ?").bind(uid).first<Tag>();
}

export async function registerTag(
  db: D1Database,
  uid: string,
  keyVersion: number,
  source: Tag["source"],
): Promise<void> {
  await db
    .prepare("INSERT INTO tags (uid, key_version, source, created_at) VALUES (?, ?, ?, ?)")
    .bind(uid, keyVersion, source, Date.now())
    .run();
}

/**
 * True only if this counter is higher than every counter accepted before for the tag.
 * The check and the update are one statement, so two requests carrying the same link
 * cannot both succeed.
 */
export async function acceptCounter(db: D1Database, uid: string, counter: number): Promise<boolean> {
  const result = await db
    .prepare("UPDATE tags SET last_counter = ?1 WHERE uid = ?2 AND last_counter < ?1")
    .bind(counter, uid)
    .run();
  return result.meta.changes === 1;
}
