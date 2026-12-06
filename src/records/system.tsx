// The system page and scene 2, the visit log (spec sections 8.3 and 9), without AI. The tech's note
// becomes a card the tech can edit, then confirms. Phase 4 adds the note-to-card AI step.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor, type Access } from "../access";
import type { AppEnv } from "../env";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { CallButton, ProviderHeader } from "../pages/brand";
import { APP_NAME, Layout } from "../pages/layout";
import { PhotoInput } from "../pages/photo-input";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { readTapPass } from "../tags/pass";
import { nextDueAt, warrantyDueAt } from "./due";
import { isOwnUnusedPhoto } from "./photos";
import { getThing, logsFor, type LogEntry, type ThingRecord, type VisitCard } from "./things";

export const systemRoutes = new Hono<AppEnv>();

const MAX_NOTE = 4000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The card a note becomes. Phase 4 puts the note-to-card AI call here, and this stays as its
 * fallback for when AI is slow, down or over its daily cap (spec section 8.3, step 5).
 */
export function draftCard(note: string): VisitCard {
  return { summary: note, work_done: [], parts: [], follow_up: "" };
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const lines = (value: unknown) =>
  text(value)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function VerifiedLine(props: { access: Access }) {
  return props.access.verifiedOnSite ? (
    <p class="ok">Verified on site.</p>
  ) : (
    <p class="warn">Not verified on site. Tap the tag to mark this visit verified.</p>
  );
}

/** The details anyone may see (spec section 7). A field added to a kind later stays private until it is added here. */
const PUBLIC_FIELDS = ["manufacturer", "model", "filter_size"];

/** When the next tune-up is due, or that it is overdue. Nothing for a kind without an interval. */
export function DueLine(props: { thing: ThingRecord; timeZone: string }) {
  const due = nextDueAt(props.thing);
  if (due === null) return null;
  return due < Date.now() ? (
    <p class="warn">Tune-up was due in {formatMonth(due, props.timeZone)}.</p>
  ) : (
    <p>Next tune-up due: {formatMonth(due, props.timeZone)}</p>
  );
}

/** What anyone sees who is not the owner and not a member of a provider with a grant (spec section 7). */
function PublicCard(props: { thing: ThingRecord; me: SignedIn | null; timeZone: string }) {
  const { thing } = props;
  const provider = thing.service_provider_name ?? "its service provider";
  const fields = thing.fields.filter((field) => PUBLIC_FIELDS.includes(field.key) && thing.details[field.key]);
  return (
    <Layout title={thing.name}>
      <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} />
      <h1>{thing.name}</h1>
      <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      <div class="actions">
        <CallButton phone={thing.service_provider_phone} />
      </div>
      {fields.length ? (
        <table>
          <tbody>
            {fields.map((field) => (
              <tr>
                <th>{field.label}</th>
                <td>{thing.details[field.key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <DueLine thing={thing} timeZone={props.timeZone} />
      <NotWorking thing={thing} />
      <p>Your home? Ask {provider} to send you an invite.</p>
      {props.me ? null : (
        <p>
          <a class="button" href={signInLink(`/s/${thing.id}`)}>
            Sign in
          </a>
        </p>
      )}
      <p class="hint">
        Maintained with {APP_NAME} by {provider}.
      </p>
    </Layout>
  );
}

function Entry(props: { log: LogEntry; timeZone: string }) {
  const { log } = props;
  const title = {
    setup: "Tag placed",
    visit: "Visit",
    service_request: "Service request",
    warranty_registered: "Warranty registered",
    correction: "Correction",
  }[log.type];
  return (
    <div class="entry">
      <p>
        <strong>{title}</strong>, {formatDate(log.created_at, props.timeZone)}
        {log.provider_name ? `, ${log.provider_name}` : ""}
      </p>
      {log.type === "setup" || log.type === "visit" ? (
        <p class={log.verified_on_site ? "ok" : "warn"}>{log.verified_on_site ? "Verified on site" : "Not verified on site"}</p>
      ) : null}
      {log.type === "service_request" ? (
        <>
          <p>Sent to {log.card.to_provider_name}.</p>
          {log.card.message ? <p>{log.card.message}</p> : null}
          <p>From {[log.card.name, log.card.email, log.card.phone].filter(Boolean).join(", ")}</p>
        </>
      ) : null}
      {log.card.summary ? <p>{log.card.summary}</p> : null}
      {log.card.work_done?.length ? (
        <>
          <p>Work done:</p>
          <ul>
            {log.card.work_done.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
        </>
      ) : null}
      {log.card.parts?.length ? (
        <>
          <p>Parts:</p>
          <ul>
            {log.card.parts.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
        </>
      ) : null}
      {log.card.follow_up ? <p>Follow-up: {log.card.follow_up}</p> : null}
      {log.photo_ids.map((id) => (
        <img class="preview" src={`/photo/${id}`} alt="Photo from this visit" />
      ))}
    </div>
  );
}

/** "Service request sent to [provider] on [date]", until a visit follows it (spec section 8.5, step 4). */
export function RequestSent(props: { thing: ThingRecord; timeZone: string }) {
  const { thing } = props;
  if (thing.last_request_at === null || (thing.last_visit_at !== null && thing.last_visit_at > thing.last_request_at)) return null;
  return (
    <p class="ok">
      Service request sent to {thing.service_provider_name ?? "your provider"} on {formatDate(thing.last_request_at, props.timeZone, false)}.
    </p>
  );
}

/** Next due, and for a new install the install and warranty lines (spec sections 8.4 and 8.6). */
function ServiceLines(props: { thing: ThingRecord; access: Access; timeZone: string }) {
  const { thing, access, timeZone } = props;
  const warrantyDue = warrantyDueAt(thing);
  return (
    <>
      <DueLine thing={thing} timeZone={timeZone} />
      {thing.new_install ? (
        <p>
          Installed by {thing.installed_by ?? "its provider"} on {formatDate(thing.created_at, timeZone, false)}.
        </p>
      ) : null}
      {thing.registered_at !== null ? (
        <p class="ok">Warranty registered on {formatDate(thing.registered_at, timeZone, false)}.</p>
      ) : null}
      {warrantyDue !== null ? (
        <>
          <p class="warn">Warranty registration due by {formatDate(warrantyDue, timeZone, false)}.</p>
          <p class="hint">Most manufacturers need registration within 60 days for the full warranty.</p>
          {access.canLog ? (
            <form method="post" action={`/s/${thing.id}/registered`}>
              <button type="submit">Mark registered</button>
            </form>
          ) : null}
        </>
      ) : null}
    </>
  );
}

/** The kind's safety line and quick checks, for when something stops working (spec section 8.4, step 5). */
function NotWorking(props: { thing: ThingRecord }) {
  const { thing } = props;
  if (!thing.warning && thing.quick_checks.length === 0) return null;
  return (
    <>
      <h2>Not working?</h2>
      {thing.warning ? (
        <p class="warn">
          <strong>{thing.warning}</strong>
        </p>
      ) : null}
      {thing.quick_checks.length ? (
        <>
          <p>Try these first:</p>
          <ul>
            {thing.quick_checks.map((check) => (
              <li>{check}</li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function RecordPage(props: {
  thing: ThingRecord;
  access: Access;
  logs: LogEntry[];
  timeZone: string;
  note?: string;
  error?: string;
}) {
  const { thing, access } = props;
  return (
    <Layout title={thing.name}>
      {access.view === "owner" ? <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} /> : null}
      <h1>{thing.name}</h1>
      <p>{thing.place_label || "Home without a label"}</p>
      <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      <table>
        <tbody>
          {thing.fields.map((field) => (
            <tr>
              <th>{field.label}</th>
              <td>{thing.details[field.key] || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {thing.label_photo_id ? <img class="preview" src={`/photo/${thing.label_photo_id}`} alt="The label" /> : null}
      <ServiceLines thing={thing} access={access} timeZone={props.timeZone} />

      {access.canLog ? (
        <form method="post" action={`/s/${thing.id}/log/draft`}>
          <h2>Log a visit</h2>
          <VerifiedLine access={access} />
          {props.error ? <p class="warn">{props.error}</p> : null}
          <label>
            What did you do?
            <textarea name="note" rows={4} maxlength={MAX_NOTE} required>
              {props.note ?? ""}
            </textarea>
          </label>
          <p class="hint">You can dictate with the microphone on the keyboard.</p>
          <PhotoInput name="photo_id" label="Photo (optional)" />
          <button type="submit">Make log card</button>
        </form>
      ) : null}

      <NotWorking thing={thing} />
      {access.canRequestService ? (
        <>
          <RequestSent thing={thing} timeZone={props.timeZone} />
          <div class="actions">
            <CallButton phone={thing.service_provider_phone} />
            <a class="button" href={`/s/${thing.id}/request`}>
              Request service
            </a>
          </div>
        </>
      ) : null}

      <h2>History</h2>
      {props.logs.map((log) => (
        <Entry log={log} timeZone={props.timeZone} />
      ))}
      {access.view === "owner" ? (
        <>
          <p>
            <a href="/home">All your systems</a>
          </p>
          <p class="hint">Maintained with {APP_NAME}</p>
        </>
      ) : null}
      {access.view === "provider" ? (
        <p>
          <a href="/provider">Homes and what is due</a>
        </p>
      ) : null}
      {access.canLog ? <script src="/photo.js" defer></script> : null}
    </Layout>
  );
}

function CardForm(props: {
  thing: ThingRecord;
  access: Access;
  card: VisitCard;
  note: string;
  photoId: string;
  draftId: string;
  error?: string;
}) {
  const { card } = props;
  return (
    <Layout title="Check the log card">
      <h1>Check the log card</h1>
      <VerifiedLine access={props.access} />
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/s/${props.thing.id}/logs`}>
        <input type="hidden" name="draft_id" value={props.draftId} />
        <input type="hidden" name="note" value={props.note} />
        <input type="hidden" name="photo_id" value={props.photoId} />
        <label>
          Summary
          <textarea name="summary" rows={3} maxlength={1000} required>
            {card.summary}
          </textarea>
        </label>
        <label>
          Work done, one per line
          <textarea name="work_done" rows={3}>
            {card.work_done.join("\n")}
          </textarea>
        </label>
        <label>
          Parts, one per line
          <textarea name="parts" rows={2}>
            {card.parts.join("\n")}
          </textarea>
        </label>
        <label>
          Follow-up
          <input name="follow_up" value={card.follow_up} maxlength={500} />
        </label>
        {props.photoId ? <img class="preview" src={`/photo/${props.photoId}`} alt="Photo for this visit" /> : null}
        <button type="submit">Confirm</button>
      </form>
      <p>
        <a href={`/s/${props.thing.id}`}>Cancel</a>
      </p>
    </Layout>
  );
}

/** The system, who is looking, and what they may do. Null when there is no such system. */
async function load(c: Context<AppEnv>) {
  const thing = await getThing(c.env.DB, c.req.param("thingId")!);
  if (!thing) return null;
  const me = await signedIn(c);
  const pass = thing.tag_uid ? await readTapPass(c, thing.tag_uid) : null;
  return { thing, me, pass, access: accessFor(me, { thing }, pass) };
}

function notFound(c: Context<AppEnv>) {
  return c.html(
    <Layout title="System not found">
      <h1>This system was not found.</h1>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  );
}

function cannotLog(c: Context<AppEnv>, thingId: string) {
  return c.html(
    <Layout title="Cannot log here">
      <h1>You cannot log a visit on this system.</h1>
      <p>Only the provider that looks after it can.</p>
      <p>
        <a href={`/s/${thingId}`}>Back to the system</a>
      </p>
    </Layout>,
    403,
  );
}

systemRoutes.get("/s/:thingId", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, access } = loaded;
  if (access.view === "minimal") return c.html(<PublicCard thing={thing} me={me} timeZone={viewerTimeZone(c)} />);
  return c.html(
    <RecordPage thing={thing} access={access} logs={await logsFor(c.env.DB, thing.id, access)} timeZone={viewerTimeZone(c)} />,
  );
});

systemRoutes.post("/s/:thingId/log/draft", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, access } = loaded;
  if (!access.canLog) return cannotLog(c, thing.id);

  const body = await c.req.parseBody();
  const note = text(body.note);
  if (!note || note.length > MAX_NOTE) {
    const logs = await logsFor(c.env.DB, thing.id, access);
    const error = note ? "The note can be up to 4,000 letters." : "Type a note about the visit first.";
    return c.html(<RecordPage thing={thing} access={access} logs={logs} timeZone={viewerTimeZone(c)} note={note} error={error} />, 400);
  }
  return c.html(
    <CardForm thing={thing} access={access} card={draftCard(note)} note={note} photoId={text(body.photo_id)} draftId={crypto.randomUUID()} />,
  );
});

systemRoutes.post("/s/:thingId/logs", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, pass, access } = loaded;
  if (!access.canLog || !me) return cannotLog(c, thing.id);

  const body = await c.req.parseBody();
  const draftId = text(body.draft_id);
  const note = text(body.note);
  if (!UUID.test(draftId) || !note || note.length > MAX_NOTE) {
    const logs = await logsFor(c.env.DB, thing.id, access);
    return c.html(
      <RecordPage thing={thing} access={access} logs={logs} timeZone={viewerTimeZone(c)} error="That log card was not complete. Write the note again." />,
      400,
    );
  }

  // The draft id becomes the entry's id, so a second press of Confirm finds the first entry.
  const existing = await c.env.DB.prepare("SELECT 1 FROM logs WHERE id = ? AND thing_id = ?").bind(draftId, thing.id).first();
  if (existing) return c.redirect(`/s/${thing.id}`, 303);

  const card: VisitCard = {
    summary: text(body.summary) || note,
    work_done: lines(body.work_done),
    parts: lines(body.parts),
    follow_up: text(body.follow_up),
  };
  const photoId = text(body.photo_id);
  const tooLong =
    card.summary.length > 1000 ||
    card.follow_up.length > 500 ||
    [...card.work_done, ...card.parts].some((line) => line.length > 200) ||
    card.work_done.length + card.parts.length > 40;
  const badPhoto = photoId !== "" && !(await isOwnUnusedPhoto(c.env.DB, photoId, me.personId));
  if (tooLong || badPhoto) {
    const error = tooLong ? "Part of the card is too long. Shorten it and confirm again." : "Take the photo again.";
    return c.html(
      <CardForm thing={thing} access={access} card={card} note={note} photoId={badPhoto ? "" : photoId} draftId={draftId} error={error} />,
      400,
    );
  }

  // Verified on site is decided here, from this request's own tap pass, never from the form.
  await c.env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, photo_ids,
       verified_on_site, tap_started_at, created_at)
     VALUES (?, ?, 'visit', ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO NOTHING`,
  )
    .bind(
      draftId,
      thing.id,
      me.personId,
      access.providerId,
      note,
      JSON.stringify(card),
      JSON.stringify(photoId ? [photoId] : []),
      access.verifiedOnSite ? 1 : 0,
      access.verifiedOnSite && pass ? pass.created_at : null,
      Date.now(),
    )
    .run();
  return c.redirect(`/s/${thing.id}`, 303);
});

// Spec section 8.6: a member of a provider with a grant marks a new install's warranty registered,
// after registering it on the manufacturer's site. The database keeps one such entry per system,
// so a second press writes nothing.
systemRoutes.post("/s/:thingId/registered", async (c) => {
  const loaded = await load(c);
  if (!loaded) return notFound(c);
  const { thing, me, access } = loaded;
  if (!access.canLog || !me) return cannotLog(c, thing.id);

  if (thing.new_install) {
    await c.env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'warranty_registered', ?, ?, '{}', ?, ?)
       ON CONFLICT DO NOTHING`,
    )
      .bind(crypto.randomUUID(), thing.id, me.personId, access.providerId, access.verifiedOnSite ? 1 : 0, Date.now())
      .run();
  }
  return c.redirect(`/s/${thing.id}`, 303);
});
