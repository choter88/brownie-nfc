// Scene 4, request service (spec section 8.5): the owner sends the provider that holds the
// system's service button a request by email, and the request joins the system's history.

import { Hono } from "hono";
import type { Context } from "hono";
import { accessFor } from "../access";
import { sendEmail, type Email } from "../email";
import type { AppEnv } from "../env";
import { CallButton, ProviderHeader } from "../pages/brand";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { Layout, Stopped } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import { nextDueAt } from "./due";
import { getThing, type RequestCard, type ThingRecord } from "./things";

export const requestRoutes = new Hono<AppEnv>();

const DAY = 86_400_000;
const MAX_MESSAGE = 1000;
const REQUESTS_PER_DAY = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PHONE = /^[\d\s()+.-]{7,30}$/;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function RequestForm(props: { thing: ThingRecord; me: SignedIn; requestId: string; message?: string; phone?: string; error?: string }) {
  const { thing, me } = props;
  return (
    <Layout title="Request service">
      <ProviderHeader name={thing.service_provider_name} logo={thing.service_provider_logo} />
      <h1>Request service</h1>
      <p>{[thing.name, thing.place_label].filter(Boolean).join(", ")}</p>
      {props.error ? <p class="warn">{props.error}</p> : null}
      <form method="post" action={`/s/${thing.id}/request`}>
        <input type="hidden" name="request_id" value={props.requestId} />
        <label>
          What is going on? (optional)
          <textarea name="message" rows={4} maxlength={MAX_MESSAGE}>
            {props.message ?? ""}
          </textarea>
        </label>
        <label>
          Phone number, if you would like a call back (optional)
          <input type="tel" name="phone" value={props.phone ?? ""} maxlength={30} autocomplete="tel" />
        </label>
        <p class="hint">
          {thing.service_provider_name} gets your name ({me.name ?? me.email}), your email address ({me.email}) and this system's details.
        </p>
        <button type="submit">Send request</button>
      </form>
      <p>
        <a href={`/s/${thing.id}`}>Cancel</a>
      </p>
    </Layout>
  );
}

/** The system, its owner, and where the request goes. Otherwise the response for someone who may not ask here. */
async function load(c: Context<AppEnv>) {
  const thing = await getThing(c.env.DB, c.req.param("thingId")!);
  if (!thing) return { response: c.html(<Stopped title="This system was not found." />, 404) };
  const me = await signedIn(c);
  if (!me) return { response: c.redirect(signInLink(`/s/${thing.id}/request`), c.req.method === "GET" ? 302 : 303) };
  const { service_provider_id: providerId, service_provider_email: providerEmail } = thing;
  if (!accessFor(me, { thing }, null).canRequestService || !providerId || !providerEmail) {
    return {
      response: c.html(
        <Stopped title="You cannot request service here.">
          <p>Only the owner of the home can, and only when a service provider looks after the system.</p>
        </Stopped>,
        403,
      ),
    };
  }
  return { thing, me, providerId, providerEmail };
}

/** " (about 7 years old)" after a year made, or nothing for this year and for anything that is not a year. */
function ageNote(yearMade: string): string {
  const age = new Date().getUTCFullYear() - Number(yearMade);
  return age > 0 ? ` (about ${age} ${age === 1 ? "year" : "years"} old)` : "";
}

/** The email the provider gets (spec section 8.5, step 3): text and one link, with the owner as the reply-to address. */
async function requestEmail(
  c: Context<AppEnv>,
  r: { thing: ThingRecord; me: SignedIn; providerId: string; providerEmail: string; message: string; phone: string },
): Promise<Email> {
  const { thing, me } = r;
  const timeZone = viewerTimeZone(c);
  // Only this provider's own last visit is quoted, so one provider's work never reaches another.
  const last = await c.env.DB.prepare(
    `SELECT card, created_at FROM logs WHERE thing_id = ? AND type = 'visit' AND author_provider_id = ?
     ORDER BY created_at DESC, rowid DESC LIMIT 1`,
  )
    .bind(thing.id, r.providerId)
    .first<{ card: string; created_at: number }>();
  const due = nextDueAt(thing);
  const name = me.name ?? me.email;
  const details = thing.fields
    .filter((field) => thing.details[field.key])
    .map((field) => `${field.label}: ${thing.details[field.key]}${field.key === "year_made" ? ageNote(thing.details[field.key]) : ""}`);

  const lines = [
    `${name} asked for service on this system.`,
    "",
    `Message: ${r.message || "None."}`,
    "",
    `Name: ${name}`,
    `Email: ${me.email}`,
    ...(r.phone ? [`Phone: ${r.phone}`] : []),
    "",
    `System: ${thing.name}`,
    ...details,
    `Home: ${thing.place_label || "No name given"}`,
    last ? `Last visit: ${formatDate(last.created_at, timeZone, false)}. ${JSON.parse(last.card).summary ?? ""}`.trim() : "Last visit: none recorded.",
    ...(due === null ? [] : [`Next tune-up due: ${formatMonth(due, timeZone)}`]),
    "",
    "Open the system, with its photo:",
    `${new URL(c.req.url).origin}/s/${thing.id}`,
    "",
    `Reply to this email to answer ${name}.`,
  ];
  return {
    to: r.providerEmail,
    subject: `Service request: ${[thing.name, thing.place_label].filter(Boolean).join(", ")}`,
    text: lines.join("\n"),
    replyTo: me.email,
  };
}

requestRoutes.get("/s/:thingId/request", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  return c.html(<RequestForm thing={loaded.thing} me={loaded.me} requestId={crypto.randomUUID()} />);
});

requestRoutes.post("/s/:thingId/request", async (c) => {
  const loaded = await load(c);
  if ("response" in loaded) return loaded.response;
  const { thing, me, providerId } = loaded;

  const body = await c.req.parseBody();
  const requestId = text(body.request_id);
  const message = text(body.message);
  const phone = text(body.phone);
  /** The form again, with what was typed. A new id makes the next try a new request. */
  const again = (error: string, status: 400 | 502, id = requestId) =>
    c.html(<RequestForm thing={thing} me={me} requestId={id} message={message} phone={phone} error={error} />, status);

  if (!UUID.test(requestId)) return again("That form was not complete. Send it again.", 400, crypto.randomUUID());
  if (message.length > MAX_MESSAGE) return again("The message can be up to 1,000 letters.", 400);
  if (phone && !PHONE.test(phone)) return again("The phone number should be digits, like 714 555 0100.", 400);

  // The request's id becomes the entry's id, so a second press of Send finds the first entry.
  // An id that already belongs to any other entry is refused. It would send an email that is
  // never recorded, and would not count toward the daily limit.
  const existing = await c.env.DB.prepare("SELECT thing_id, type FROM logs WHERE id = ?")
    .bind(requestId)
    .first<{ thing_id: string; type: string }>();
  if (existing) {
    if (existing.thing_id === thing.id && existing.type === "service_request") return c.redirect(`/s/${thing.id}`, 303);
    return again("That form was not complete. Send it again.", 400, crypto.randomUUID());
  }

  // Spec section 11: at most 3 requests per system per day, counted in the database.
  // ponytail: counted before the email goes, so two different requests sent in the same instant
  // can both pass. Only the owner can send them. Count inside the insert if that ever matters.
  const recent = await c.env.DB.prepare("SELECT count(*) AS n FROM logs WHERE thing_id = ? AND type = 'service_request' AND created_at > ?")
    .bind(thing.id, Date.now() - DAY)
    .first<{ n: number }>();
  if (recent!.n >= REQUESTS_PER_DAY) {
    return c.html(
      <Layout title="Too many requests today">
        <h1>This system has had {REQUESTS_PER_DAY} requests in the last day.</h1>
        <p>To reach {thing.service_provider_name} sooner, call them.</p>
        <div class="actions">
          <CallButton phone={thing.service_provider_phone} />
        </div>
        <p>
          <a href={`/s/${thing.id}`}>Back to the system</a>
        </p>
      </Layout>,
      429,
    );
  }

  // The email goes first. If it fails, nothing is recorded, so the history never shows a request
  // the provider did not get. Two presses in the same instant carry the same key, so the email
  // service sends one, and sendEmail waits for the first press's answer before giving its own.
  const email = await requestEmail(c, { ...loaded, message, phone });
  if (!(await sendEmail(c.env, { ...email, idempotencyKey: `request-${requestId}` }))) {
    return again(`The request could not be sent. Try again in a moment, or call ${thing.service_provider_name}.`, 502, crypto.randomUUID());
  }

  const card: RequestCard = {
    message,
    name: me.name ?? "",
    email: me.email,
    phone,
    to_provider_id: providerId,
    to_provider_name: thing.service_provider_name ?? "",
  };
  await c.env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'service_request', ?, ?, 0, ?)
     ON CONFLICT (id) DO NOTHING`,
  )
    .bind(requestId, thing.id, me.personId, JSON.stringify(card), Date.now())
    .run();
  return c.redirect(`/s/${thing.id}`, 303);
});
