// Reading records: systems, their history, the kinds of system, and a tech's recent homes.

import type { Access } from "../access";

export type KindField = { key: string; label: string };

/** What a kind's definition holds (spec section 6). Version 1 has fields only. */
export type KindDefinition = {
  fields: KindField[];
  /** Months between tune-ups, or null for a kind without an interval. */
  service_every_months: number | null;
  /** Safe checks a homeowner can make before asking for service. */
  quick_checks: string[];
  /** A safety line shown above the checks, such as the gas warning. */
  warning: string | null;
};

export type Kind = { id: string; slug: string; name: string } & KindDefinition;

/** Reads a definition from the database, filling in what version 1 leaves out. */
export function readDefinition(json: string): KindDefinition {
  const d = JSON.parse(json);
  return {
    fields: d.fields,
    service_every_months: d.service_every_months ?? null,
    quick_checks: d.quick_checks ?? [],
    warning: d.warning ?? null,
  };
}

/** One system with everything its page and the access rules need. */
export type ThingRecord = KindDefinition & {
  id: string;
  name: string;
  details: Record<string, string>;
  unit_photo_id: string;
  label_photo_id: string | null;
  created_at: number;
  kind_name: string;
  place_id: string;
  place_label: string | null;
  owner_person_id: string | null;
  /** The provider that holds the service button. */
  service_provider_id: string | null;
  service_provider_name: string | null;
  /** For the Call button and the logo on the public card and the owner's pages. */
  service_provider_phone: string | null;
  service_provider_logo: string | null;
  /** Where a service request is emailed. */
  service_provider_email: string | null;
  tag_uid: string | null;
  grant_provider_ids: string[];
  /** The provider that set the system up. */
  installed_by: string | null;
  /** The setup entry says the equipment was installed on that visit. False for Phase 2 entries. */
  new_install: boolean;
  /** The latest visit by any provider, so next due is the same for everyone who may see it. */
  last_visit_at: number | null;
  registered_at: number | null;
  /** The owner's latest service request, so their pages can say it was sent. */
  last_request_at: number | null;
};

export type VisitCard = { summary: string; work_done: string[]; parts: string[]; follow_up: string };

/** What a service request records: the message, the contact details the owner shared, and who it went to. */
export type RequestCard = { message: string; name: string; email: string; phone: string; to_provider_id: string; to_provider_name: string };

export type LogEntry = {
  id: string;
  type: "setup" | "visit" | "service_request" | "warranty_registered" | "correction";
  raw_note: string | null;
  card: Partial<VisitCard & RequestCard>;
  photo_ids: string[];
  verified_on_site: boolean;
  created_at: number;
  provider_name: string | null;
};

/** The newest version of each kind, in the order they were added. */
export async function listKinds(db: D1Database): Promise<Kind[]> {
  const { results } = await db
    .prepare(
      `SELECT id, slug, name, definition FROM kinds k
       WHERE version = (SELECT max(version) FROM kinds WHERE slug = k.slug)
       ORDER BY rowid`,
    )
    .all<{ id: string; slug: string; name: string; definition: string }>();
  return results.map((k) => ({ id: k.id, slug: k.slug, name: k.name, ...readDefinition(k.definition) }));
}

type ThingRow = Omit<ThingRecord, "details" | keyof KindDefinition | "grant_provider_ids" | "new_install"> & {
  details: string;
  definition: string;
  grants: string;
  new_install: number | null;
};

/** Reads whole systems. Each caller adds the WHERE clause that picks which ones. */
export const SELECT_THINGS = `SELECT t.id, t.name, t.details, t.unit_photo_id, t.label_photo_id, t.created_at,
    k.name AS kind_name, k.definition,
    pl.id AS place_id, pl.label AS place_label, pl.owner_person_id,
    t.service_provider_id, sp.name AS service_provider_name, sp.phone AS service_provider_phone,
    sp.logo AS service_provider_logo, sp.contact_email AS service_provider_email, cp.name AS installed_by,
    (SELECT uid FROM tags WHERE thing_id = t.id AND status = 'active') AS tag_uid,
    (SELECT json_group_array(provider_id) FROM grants WHERE thing_id = t.id AND revoked_at IS NULL) AS grants,
    (SELECT json_extract(card, '$.new_install') FROM logs WHERE thing_id = t.id AND type = 'setup') AS new_install,
    (SELECT max(created_at) FROM logs WHERE thing_id = t.id AND type = 'visit') AS last_visit_at,
    (SELECT created_at FROM logs WHERE thing_id = t.id AND type = 'warranty_registered') AS registered_at,
    (SELECT max(created_at) FROM logs WHERE thing_id = t.id AND type = 'service_request') AS last_request_at
  FROM things t
  JOIN kinds k ON k.id = t.kind_id
  JOIN places pl ON pl.id = t.place_id
  LEFT JOIN providers sp ON sp.id = t.service_provider_id
  LEFT JOIN providers cp ON cp.id = t.created_by_provider_id`;

export function toThing(row: ThingRow): ThingRecord {
  const { definition, grants, details, new_install, ...rest } = row;
  return {
    ...rest,
    ...readDefinition(definition),
    details: JSON.parse(details),
    grant_provider_ids: JSON.parse(grants),
    new_install: new_install === 1,
  };
}

export async function getThing(db: D1Database, id: string): Promise<ThingRecord | null> {
  const row = await db.prepare(`${SELECT_THINGS} WHERE t.id = ?`).bind(id).first<ThingRow>();
  return row ? toThing(row) : null;
}

/** Every system in the homes this person owns, home by home, in the order they were set up. */
export async function thingsOwnedBy(db: D1Database, personId: string): Promise<ThingRecord[]> {
  const { results } = await db
    .prepare(`${SELECT_THINGS} WHERE pl.owner_person_id = ? ORDER BY pl.created_at, pl.rowid, t.created_at, t.rowid`)
    .bind(personId)
    .all<ThingRow>();
  return results.map(toThing);
}

/**
 * The entries this access may see, newest first. The owner sees every entry. A provider sees its
 * own entries and the service requests sent to it, so a second provider never sees the first
 * one's work (spec section 7).
 */
export async function logsFor(db: D1Database, thingId: string, access: Access): Promise<LogEntry[]> {
  if (access.view !== "owner" && access.view !== "provider") return [];
  // The owner sees every entry, so a provider view must name its provider or see nothing.
  if (access.view === "provider" && !access.providerId) return [];
  const { results } = await db
    .prepare(
      `SELECT l.id, l.type, l.raw_note, l.card, l.photo_ids, l.verified_on_site, l.created_at, pr.name AS provider_name
       FROM logs l LEFT JOIN providers pr ON pr.id = l.author_provider_id
       WHERE l.thing_id = ?1 AND (?2 IS NULL OR l.author_provider_id = ?2
         OR (l.type = 'service_request' AND json_extract(l.card, '$.to_provider_id') = ?2))
       ORDER BY l.created_at DESC, l.rowid DESC`,
    )
    .bind(thingId, access.view === "owner" ? null : access.providerId)
    .all<Omit<LogEntry, "card" | "photo_ids" | "verified_on_site"> & { card: string; photo_ids: string; verified_on_site: number }>();
  return results.map((l) => ({
    ...l,
    card: JSON.parse(l.card),
    photo_ids: JSON.parse(l.photo_ids),
    verified_on_site: l.verified_on_site === 1,
  }));
}

export type RecentPlace = { id: string; label: string | null; created_at: number; systems: string };

/** The five homes this person most recently set up a system in (spec section 8.2, step 5). */
export async function recentPlaces(db: D1Database, personId: string): Promise<RecentPlace[]> {
  const { results } = await db
    .prepare(
      `SELECT pl.id, pl.label, pl.created_at,
         (SELECT group_concat(k.name, ', ') FROM things t2 JOIN kinds k ON k.id = t2.kind_id WHERE t2.place_id = pl.id) AS systems
       FROM logs l
       JOIN things t ON t.id = l.thing_id
       JOIN places pl ON pl.id = t.place_id
       WHERE l.type = 'setup' AND l.author_person_id = ?
       GROUP BY pl.id
       ORDER BY max(l.created_at) DESC, max(l.rowid) DESC
       LIMIT 5`,
    )
    .bind(personId)
    .all<RecentPlace>();
  return results;
}

/** Every system whose service button this provider holds, newest first (spec section 8.7). */
export async function thingsServicedBy(db: D1Database, providerId: string): Promise<ThingRecord[]> {
  // ponytail: reads all of them in one query. Right for hundreds of systems. Past a few thousand,
  // move the due dates into the query and read only what is due.
  const { results } = await db
    .prepare(`${SELECT_THINGS} WHERE t.service_provider_id = ? ORDER BY t.created_at DESC, t.rowid DESC`)
    .bind(providerId)
    .all<ThingRow>();
  return results.map(toThing);
}
