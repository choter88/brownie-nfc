// Rows for tests, written straight to the database. Each call makes new, unique rows.

import { env } from "cloudflare:workers";
import { registerTag } from "../src/tags/registry";

let serial = 0;
const next = () => ++serial;

/** The furnace kind at version 1, seeded by migrations/0002_records.sql. */
export const FURNACE = "e339d82b-e00f-428a-b941-4aa1a474ffc2";
/** The furnace kind at version 2, seeded by migrations/0003_kinds_v2.sql. Setup offers this one. */
export const FURNACE_V2 = "bf37e7ff-35d4-4cb5-ae14-0936740a6d09";
/** The "Other" kind at version 2. It has no interval and no quick checks. */
export const OTHER_V2 = "50fdfc9a-20c5-4a33-a32d-77350c6853bb";

export async function addProvider(name = "Test Heating"): Promise<string> {
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO providers (id, name, contact_email, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, name, `office${next()}@example.com`, Date.now())
    .run();
  return id;
}

/** A person, optionally a member of a provider. */
export async function addPerson(
  provider?: { id: string; role: "owner" | "tech" },
  name: string | null = "Test person",
): Promise<{ id: string; email: string }> {
  const id = crypto.randomUUID();
  const email = `person${next()}@example.com`;
  await env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, email, name, Date.now())
    .run();
  if (provider) {
    await env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES (?, ?, ?, ?)")
      .bind(provider.id, id, provider.role, Date.now())
      .run();
  }
  return { id, email };
}

/** A photo row only. Tests that serve the file also put it in R2. */
export async function addPhoto(personId: string): Promise<string> {
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO photos (id, uploaded_by_person_id, bytes, created_at) VALUES (?, ?, 4, ?)")
    .bind(id, personId, Date.now())
    .run();
  return id;
}

/** A fresh blank simulated tag, with its chip counter at 0. */
export async function addBlankTag(): Promise<string> {
  const uid = "FFAA" + next().toString(16).toUpperCase().padStart(10, "0");
  await registerTag(env.DB, uid, 0, "simulated");
  await env.DB.prepare("INSERT INTO sim_tags (uid, counter) VALUES (?, 0)").bind(uid).run();
  return uid;
}

export type SeededThing = {
  thingId: string;
  placeId: string;
  tagUid: string;
  unitPhotoId: string;
  labelPhotoId: string | null;
};

/**
 * A home with one system in the state setup leaves it: an active tag, a service grant and a setup log.
 * By default the system is a version 1 furnace set up now, and its setup entry has no new install
 * flag, as Phase 2 wrote it.
 */
export async function addThing(opts: {
  providerId: string;
  techId: string;
  ownerId?: string;
  labelPhoto?: boolean;
  kindId?: string;
  newInstall?: boolean;
  createdAt?: number;
}): Promise<SeededThing> {
  const now = opts.createdAt ?? Date.now();
  const placeId = crypto.randomUUID();
  const thingId = crypto.randomUUID();
  const unitPhotoId = await addPhoto(opts.techId);
  const labelPhotoId = opts.labelPhoto ? await addPhoto(opts.techId) : null;
  const tagUid = await addBlankTag();
  const details = { manufacturer: "Carrier", model: "59SC5", serial: "SN-12345", year_made: "2019" };

  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO places (id, label, owner_person_id, created_by_provider_id, created_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(placeId, "12 Oak Street", opts.ownerId ?? null, opts.providerId, now),
    env.DB.prepare(
      `INSERT INTO things (id, place_id, kind_id, name, details, unit_photo_id, label_photo_id,
         service_provider_id, created_by_provider_id, created_at)
       VALUES (?, ?, ?, 'Furnace', ?, ?, ?, ?, ?, ?)`,
    ).bind(thingId, placeId, opts.kindId ?? FURNACE, JSON.stringify(details), unitPhotoId, labelPhotoId, opts.providerId, opts.providerId, now),
    env.DB.prepare("UPDATE tags SET status = 'active', thing_id = ? WHERE uid = ?").bind(thingId, tagUid),
    env.DB.prepare(
      "INSERT INTO grants (id, thing_id, provider_id, scope, granted_by, created_at) VALUES (?, ?, ?, 'service', 'setup', ?)",
    ).bind(crypto.randomUUID(), thingId, opts.providerId, now),
    env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'setup', ?, ?, ?, 1, ?)`,
    ).bind(
      crypto.randomUUID(),
      thingId,
      opts.techId,
      opts.providerId,
      JSON.stringify({ tag_uid: tagUid, ...(opts.newInstall ? { new_install: true } : {}) }),
      now,
    ),
  ]);
  return { thingId, placeId, tagUid, unitPhotoId, labelPhotoId };
}

/** A provider, one of its techs, and a system that provider set up. */
export async function addProviderWithThing(
  thing: { kindId?: string; newInstall?: boolean; createdAt?: number } = {},
): Promise<SeededThing & { providerId: string; techId: string }> {
  const providerId = await addProvider();
  const tech = await addPerson({ id: providerId, role: "tech" });
  return { providerId, techId: tech.id, ...(await addThing({ providerId, techId: tech.id, ...thing })) };
}
