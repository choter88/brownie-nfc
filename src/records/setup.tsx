// Scene 1, tag setup (spec section 8.2), without AI: the tech types the details. Phase 4 adds the
// label reader on top of this same form.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor, type Access } from "../access";
import type { AppEnv } from "../env";
import { formatDate, viewerTimeZone } from "../pages/format";
import { Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
import { normalizeEmail } from "../signin/codes";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { readTapPass, type TapPass } from "../tags/pass";
import { getTag } from "../tags/registry";
import { notActive } from "../tags/routes";
import { startHandoff } from "./handoff";
import { isOwnUnusedPhoto } from "./photos";
import { listKinds, recentPlaces, type Kind, type KindField, type RecentPlace } from "./things";

export const setupRoutes = new Hono<AppEnv>();

const MAX_TEXT = 100;

type SetupValues = {
  kind_id: string;
  fields: Record<string, string>;
  unit_photo_id: string;
  label_photo_id: string;
  /** A recent home's id, or "new". */
  place: string;
  new_place_label: string;
  /** For a new home: where the homeowner's invite is emailed. Empty when the tech left it out. */
  owner_email: string;
  new_install: boolean;
};

/** Every field any kind shows, in the order the kinds list them. */
function allFields(kinds: Kind[]): KindField[] {
  const seen = new Map<string, KindField>();
  for (const kind of kinds) for (const field of kind.fields) if (!seen.has(field.key)) seen.set(field.key, field);
  return [...seen.values()];
}

/**
 * For a field only some kinds have, the classes public/app.css uses to show it once one of those
 * kinds is chosen. Undefined for a field every kind has.
 */
function onlyFor(field: KindField, kinds: Kind[]): string | undefined {
  const owners = kinds.filter((kind) => kind.fields.some((f) => f.key === field.key));
  return owners.length === kinds.length ? undefined : ["only", ...owners.map((kind) => `for-${kind.slug}`)].join(" ");
}

function placeName(place: RecentPlace, timeZone: string): string {
  const name = place.label || `Home added ${formatDate(place.created_at, timeZone, false)}`;
  return `${name} (${place.systems})`;
}

function NotSetUp(props: { uid: string; access: Access; me: SignedIn | null }) {
  const here = `/setup/${props.uid}`;
  // Signed in, but not as a member of any service company. Without this the page is a dead end.
  const outsider = props.access.view === "not_set_up" ? props.me : null;
  return (
    <Layout title="Tag not set up yet">
      <h1>This tag is not set up yet.</h1>
      {props.access.view === "setup_needs_tap" ? <p>Setting it up needs a fresh tap. Tap the tag again to start.</p> : null}
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(here)}>
            Sign in
          </a>
        </p>
      )}
      {outsider ? <p>You are signed in as {outsider.email}. Only a member of a service company can set up a tag.</p> : null}
      {outsider ? (
        <form method="post" action="/signout">
          <input type="hidden" name="next" value={here} />
          <button type="submit">Sign in as someone else</button>
        </form>
      ) : null}
    </Layout>
  );
}

function SetupForm(props: {
  uid: string;
  kinds: Kind[];
  places: RecentPlace[];
  values: SetupValues;
  timeZone: string;
  error?: string;
}) {
  const { values } = props;
  return (
    <Layout title="Set up this tag">
      <h1>Set up this tag</h1>
      <p class="ok">Verified tap.</p>
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/setup/${props.uid}`}>
        <p>
          <label>
            What is it?
            <select name="kind_id" required>
              <option value="">Choose one</option>
              {props.kinds.map((kind) => (
                <option value={kind.id} class={`k-${kind.slug}`} selected={kind.id === values.kind_id}>
                  {kind.name}
                </option>
              ))}
            </select>
          </label>
        </p>
        {allFields(props.kinds).map((field) => (
          <p class={onlyFor(field, props.kinds)}>
            <label>
              {field.label}
              <input
                name={`field_${field.key}`}
                value={values.fields[field.key] ?? ""}
                maxlength={MAX_TEXT}
                inputmode={field.key === "year_made" ? "numeric" : undefined}
                autocomplete="off"
              />
            </label>
          </p>
        ))}
        <PhotoInput name="unit_photo_id" label="Photo of the unit (needed)" value={values.unit_photo_id} />
        <PhotoInput name="label_photo_id" label="Photo of the label (optional)" value={values.label_photo_id} />
        <fieldset>
          <legend>Which home?</legend>
          {props.places.map((place) => (
            <label class="choice">
              <input type="radio" name="place" value={place.id} checked={values.place === place.id} required />
              {placeName(place, props.timeZone)}
            </label>
          ))}
          <label class="choice">
            <input type="radio" name="place" value="new" checked={values.place === "new"} required />A new home
          </label>
          <label>
            Name for a new home, such as the street (optional)
            <input name="new_place_label" value={values.new_place_label} maxlength={MAX_TEXT} />
          </label>
          <label>
            Homeowner's email for a new home, to send their invite (optional)
            <input type="email" name="owner_email" value={values.owner_email} maxlength={254} autocomplete="off" />
          </label>
        </fieldset>
        <label class="choice">
          <input type="checkbox" name="new_install" value="1" checked={values.new_install} />
          This is a new install
        </label>
        <p class="hint">Tick it if you installed this equipment on this visit.</p>
        <button type="submit">Confirm setup</button>
      </form>
      <script src="/photo.js" defer></script>
    </Layout>
  );
}

function readValues(body: Record<string, unknown>, fields: KindField[]): SetupValues {
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  return {
    kind_id: text("kind_id"),
    fields: Object.fromEntries(fields.map((f) => [f.key, text(`field_${f.key}`)])),
    unit_photo_id: text("unit_photo_id"),
    label_photo_id: text("label_photo_id"),
    place: text("place") || "new",
    new_place_label: text("new_place_label"),
    owner_email: text("owner_email"),
    new_install: text("new_install") === "1",
  };
}

/** What is wrong with the form, in plain words, or null when it can be saved. */
async function problemWith(db: D1Database, values: SetupValues, kinds: Kind[], me: SignedIn, providerId: string): Promise<{ message: string; clear?: "unit_photo_id" | "label_photo_id" } | null> {
  if (!kinds.some((k) => k.id === values.kind_id)) return { message: "Choose what kind of system this is." };
  if ([...Object.values(values.fields), values.new_place_label].some((v) => v.length > MAX_TEXT)) {
    return { message: `Each box holds up to ${MAX_TEXT} letters.` };
  }
  const year = values.fields.year_made;
  if (year && !/^(19|20)\d\d$/.test(year)) return { message: "Year made should be four digits, like 2019." };
  if (!values.unit_photo_id) return { message: "Add a photo of the unit." };
  if (!(await isOwnUnusedPhoto(db, values.unit_photo_id, me.personId))) return { message: "Take the photo of the unit again.", clear: "unit_photo_id" };
  if (values.label_photo_id && !(await isOwnUnusedPhoto(db, values.label_photo_id, me.personId))) {
    return { message: "Take the photo of the label again.", clear: "label_photo_id" };
  }
  if (values.place === "new" && values.owner_email && !normalizeEmail(values.owner_email)) {
    return { message: "The homeowner's email should be a full address, like name@example.com." };
  }
  if (values.place !== "new") {
    const place = await db
      .prepare("SELECT created_by_provider_id FROM places WHERE id = ?")
      .bind(values.place)
      .first<{ created_by_provider_id: string }>();
    if (place?.created_by_provider_id !== providerId) return { message: "Choose the home again." };
  }
  return null;
}

/**
 * Spec section 8.2, step 6, as one transaction: create the home if new, create the system, link the
 * tag and mark it active, give the provider a grant and the service button, and write the setup
 * entry. Every statement only acts while the tag is still blank, so a second press of Confirm, or
 * two phones at once, changes nothing. Returns the new system's id, or null if the tag was no
 * longer blank.
 */
export async function setUpTag(
  db: D1Database,
  s: {
    uid: string;
    me: SignedIn;
    providerId: string;
    pass: TapPass;
    kind: Kind;
    details: Record<string, string>;
    unitPhotoId: string;
    labelPhotoId: string | null;
    place: { id: string } | { label: string | null };
    /** The equipment was installed on this visit (spec section 8.2, step 6). */
    newInstall: boolean;
  },
): Promise<string | null> {
  const now = Date.now();
  const thingId = crypto.randomUUID();
  const placeId = "id" in s.place ? s.place.id : crypto.randomUUID();
  const tagIsBlank = "EXISTS (SELECT 1 FROM tags WHERE uid = ? AND status = 'blank')";
  const tagIsLinked = "EXISTS (SELECT 1 FROM tags WHERE uid = ? AND thing_id = ?)";

  const statements: D1PreparedStatement[] = [];
  if (!("id" in s.place)) {
    statements.push(
      db
        .prepare(`INSERT INTO places (id, label, created_by_provider_id, created_at) SELECT ?, ?, ?, ? WHERE ${tagIsBlank}`)
        .bind(placeId, s.place.label, s.providerId, now, s.uid),
    );
  }
  statements.push(
    db
      .prepare(
        `INSERT INTO things (id, place_id, kind_id, name, details, unit_photo_id, label_photo_id,
           service_provider_id, created_by_provider_id, created_at)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${tagIsBlank}`,
      )
      .bind(
        thingId,
        placeId,
        s.kind.id,
        s.kind.name,
        JSON.stringify(s.details),
        s.unitPhotoId,
        s.labelPhotoId,
        s.providerId,
        s.providerId,
        now,
        s.uid,
      ),
    db
      .prepare(
        "UPDATE tags SET status = 'active', thing_id = ?1 WHERE uid = ?2 AND status = 'blank' AND EXISTS (SELECT 1 FROM things WHERE id = ?1)",
      )
      .bind(thingId, s.uid),
    db
      .prepare(
        `INSERT INTO grants (id, thing_id, provider_id, scope, granted_by, created_at)
         SELECT ?, ?, ?, 'service', 'setup', ? WHERE ${tagIsLinked}`,
      )
      .bind(crypto.randomUUID(), thingId, s.providerId, now, s.uid, thingId),
    db
      .prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, photo_ids,
           verified_on_site, tap_started_at, created_at)
         SELECT ?, ?, 'setup', ?, ?, ?, '[]', 1, ?, ? WHERE ${tagIsLinked}`,
      )
      .bind(crypto.randomUUID(), thingId, s.me.personId, s.providerId, JSON.stringify({ tag_uid: s.uid, new_install: s.newInstall }), s.pass.created_at, now, s.uid, thingId),
  );

  const results = await db.batch(statements);
  return results.at(-1)!.meta.changes === 1 ? thingId : null;
}

/** Loads the tag and decides what this person may do with it. Returns a response when there is nothing to set up. */
async function load(c: Context<AppEnv>) {
  const uid = c.req.param("uid")!.toUpperCase();
  const tag = await getTag(c.env.DB, uid);
  if (!tag || tag.status === "retired") return { response: notActive(c) };
  if (tag.thing_id) return { response: c.redirect(`/s/${tag.thing_id}`, 303) };

  const me = await signedIn(c);
  const pass = await readTapPass(c, uid);
  return { uid, me, pass, access: accessFor(me, { blankTag: uid }, pass) };
}

setupRoutes.get("/setup/:uid", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { uid, me, access } = loaded;
  if (access.view !== "setup" || !me) return c.html(<NotSetUp uid={uid} access={access} me={me} />);

  const empty: SetupValues = {
    kind_id: "",
    fields: {},
    unit_photo_id: "",
    label_photo_id: "",
    place: "new",
    new_place_label: "",
    owner_email: "",
    new_install: false,
  };
  return c.html(
    <SetupForm
      uid={uid}
      kinds={await listKinds(c.env.DB)}
      places={await recentPlaces(c.env.DB, me.personId)}
      values={empty}
      timeZone={viewerTimeZone(c)}
    />,
  );
});

setupRoutes.post("/setup/:uid", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { uid, me, pass, access } = loaded;
  if (access.view !== "setup" || !me || !pass || !access.providerId) {
    return c.html(<NotSetUp uid={uid} access={access} me={me} />, 403);
  }

  const kinds = await listKinds(c.env.DB);
  const values = readValues(await c.req.parseBody(), allFields(kinds));
  const problem = await problemWith(c.env.DB, values, kinds, me, access.providerId);
  if (problem) {
    if (problem.clear) values[problem.clear] = "";
    const places = await recentPlaces(c.env.DB, me.personId);
    return c.html(
      <SetupForm uid={uid} kinds={kinds} places={places} values={values} timeZone={viewerTimeZone(c)} error={problem.message} />,
      400,
    );
  }

  const kind = kinds.find((k) => k.id === values.kind_id)!;
  // Only the chosen kind's fields are kept, and only those that were filled in.
  const details = Object.fromEntries(kind.fields.map((f) => [f.key, values.fields[f.key]]).filter(([, v]) => v));
  const thingId = await setUpTag(c.env.DB, {
    uid,
    me,
    providerId: access.providerId,
    pass,
    kind,
    details,
    unitPhotoId: values.unit_photo_id,
    labelPhotoId: values.label_photo_id || null,
    place: values.place === "new" ? { label: values.new_place_label || null } : { id: values.place },
    newInstall: values.new_install,
  });
  if (thingId) {
    // A system added to a home that already exists goes straight to its page. A new invite would
    // cancel the one the homeowner may already hold.
    if (values.place !== "new") return c.redirect(`/s/${thingId}`, 303);
    // A new home gets its handoff: a one-time code for the homeowner, emailed too when the tech
    // gave an address. A second press of Confirm skips this and lands on the system page.
    const home = await c.env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>();
    return c.redirect(await startHandoff(c, home!.place_id, me.personId, normalizeEmail(values.owner_email)), 303);
  }

  // The tag stopped being blank while this form was open, usually from a second press of Confirm.
  const tag = await getTag(c.env.DB, uid);
  return tag?.thing_id ? c.redirect(`/s/${tag.thing_id}`, 303) : notActive(c);
});
