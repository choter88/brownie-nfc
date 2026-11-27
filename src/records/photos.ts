// Photos (spec sections 9 and 11). The file is kept in R2 and a row in the photos table records
// who uploaded it. A photo is attached to a system or a log entry only when someone confirms.

import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { accessFor, canSeePhoto, type PhotoUse } from "../access";
import type { AppEnv, Bindings } from "../env";
import { signedIn } from "../signin/session";
import { getThing } from "./things";

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** Every JPEG file starts with the bytes FF D8 FF. */
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function savePhoto(env: Pick<Bindings, "DB" | "PHOTOS">, personId: string, bytes: Uint8Array): Promise<string> {
  const id = crypto.randomUUID();
  await env.PHOTOS.put(id, bytes, { httpMetadata: { contentType: "image/jpeg" } });
  await env.DB.prepare("INSERT INTO photos (id, uploaded_by_person_id, bytes, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, personId, bytes.length, Date.now())
    .run();
  return id;
}

export type StoredUse = {
  uploadedBy: string;
  use: "none" | "unit" | "label" | "log";
  thingId: string | null;
  logProviderId: string | null;
};

/** Who uploaded a photo and what it is attached to, or null if there is no such photo. */
export async function findPhotoUse(db: D1Database, id: string): Promise<StoredUse | null> {
  // ponytail: scans things and logs for each photo. Fine at demo size. Add indexes, or a table
  // linking logs to photos, if a provider's history grows into the thousands.
  const row = await db
    .prepare(
      `SELECT p.uploaded_by_person_id AS uploaded_by,
         (SELECT id FROM things WHERE unit_photo_id = p.id) AS unit_of,
         (SELECT id FROM things WHERE label_photo_id = p.id) AS label_of,
         (SELECT l.thing_id FROM logs l, json_each(l.photo_ids) j WHERE j.value = p.id) AS log_of,
         (SELECT l.author_provider_id FROM logs l, json_each(l.photo_ids) j WHERE j.value = p.id) AS log_provider
       FROM photos p WHERE p.id = ?`,
    )
    .bind(id)
    .first<{ uploaded_by: string; unit_of: string | null; label_of: string | null; log_of: string | null; log_provider: string | null }>();
  if (!row) return null;
  const base = { uploadedBy: row.uploaded_by, logProviderId: null };
  if (row.unit_of) return { ...base, use: "unit", thingId: row.unit_of };
  if (row.label_of) return { ...base, use: "label", thingId: row.label_of };
  if (row.log_of) return { ...base, use: "log", thingId: row.log_of, logProviderId: row.log_provider };
  return { ...base, use: "none", thingId: null };
}

/** True only for a photo this person uploaded that is not attached to anything yet. */
export async function isOwnUnusedPhoto(db: D1Database, id: string, personId: string): Promise<boolean> {
  const found = await findPhotoUse(db, id);
  return found !== null && found.use === "none" && found.uploadedBy === personId;
}

export const photoRoutes = new Hono<AppEnv>();

// The phone's script sends the shrunk photo as the whole request body and gets back its id.
photoRoutes.post("/photos", async (c) => {
  // The shared cross-site check only looks at form posts. Photos are sent by script, so this route
  // checks the Origin header itself (spec section 11).
  if (c.req.header("origin") !== new URL(c.req.url).origin) throw new HTTPException(403);

  const me = await signedIn(c);
  if (!me) return c.json({ error: "Sign in to add a photo." }, 401);
  // Only a provider's tech takes photos in Stage 0, so nobody else can fill the photo store.
  if (!me.providerId) return c.json({ error: "Only a provider's tech can add photos." }, 403);

  // Spec section 11 asks for 20 a minute per session. Counting per person is the same for a tech
  // with one phone and stricter for one with two.
  if (!(await c.env.PHOTO_LIMITER.limit({ key: me.personId })).success) {
    return c.json({ error: "Too many photos in a minute. Wait a moment, then try again." }, 429);
  }

  // Refuse early when the size is declared. The platform caps an undeclared body at 100 MB.
  if (Number(c.req.header("content-length") ?? 0) > MAX_PHOTO_BYTES) {
    return c.json({ error: "That photo is too large." }, 413);
  }
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return c.json({ error: "That photo is too large." }, 413);
  if (!isJpeg(bytes)) return c.json({ error: "Only JPEG photos can be added." }, 415);

  return c.json({ id: await savePhoto(c.env, me.personId, bytes) }, 201);
});

photoRoutes.get("/photo/:id", async (c) => {
  const id = c.req.param("id");
  const found = await findPhotoUse(c.env.DB, id);
  if (!found) return c.notFound();

  const me = await signedIn(c);
  let use: PhotoUse = { use: "none", uploadedBy: found.uploadedBy };
  if (found.use !== "none") {
    const thing = await getThing(c.env.DB, found.thingId!);
    if (!thing) return c.notFound();
    // A tap pass never changes what a person may see, only whether a visit counts as verified.
    const access = accessFor(me, { thing }, null);
    use = found.use === "log" ? { use: "log", access, logProviderId: found.logProviderId } : { use: found.use, access };
  }
  // A photo someone may not see looks the same as one that does not exist.
  if (!canSeePhoto(me, use)) return c.notFound();

  const object = await c.env.PHOTOS.get(id);
  if (!object) return c.notFound();
  return c.body(object.body, 200, { "content-type": "image/jpeg" });
});
