// Scene 5, the office page (spec sections 8.7 and 9): what is due in the next 60 days, and the
// provider's homes with the invite action.

import { Hono } from "hono";
import { accessFor, worksForProvider } from "../access";
import type { AppEnv } from "../env";
import { formatDate, formatMonth, viewerTimeZone } from "../pages/format";
import { Layout, Stopped } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn } from "../signin/session";
import { nextDueAt, warrantyDueAt } from "./due";
import { thingsServicedBy, type ThingRecord } from "./things";

export const providerRoutes = new Hono<AppEnv>();

const DAY = 86_400_000;
const DUE_WINDOW_DAYS = 60;

type Due = { thing: ThingRecord; at: number; what: "tune-up" | "warranty" };

/** Tune-ups due within 60 days or already past, and warranty registrations due in that window, soonest first. */
export function dueSoon(things: ThingRecord[], now: number): Due[] {
  const until = now + DUE_WINDOW_DAYS * DAY;
  const due: Due[] = [];
  for (const thing of things) {
    const tuneUp = nextDueAt(thing);
    if (tuneUp !== null && tuneUp <= until) due.push({ thing, at: tuneUp, what: "tune-up" });
    const warranty = warrantyDueAt(thing);
    if (warranty !== null && warranty <= until) due.push({ thing, at: warranty, what: "warranty" });
  }
  return due.sort((a, b) => a.at - b.at);
}

providerRoutes.get("/provider", async (c) => {
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink("/provider"), 302);
  if (!worksForProvider(me)) {
    return c.html(
      <Stopped title="This page is for service providers.">
        <p>If you own a home, your systems are on the home page.</p>
      </Stopped>,
      403,
    );
  }

  // Both lists are picked by this person's own provider, so nothing here belongs to anyone else. The
  // access rules still have the last word on each system, so one whose grant has ended is left out.
  const provider = await c.env.DB.prepare("SELECT name FROM providers WHERE id = ?").bind(me.providerId).first<{ name: string }>();
  const things = (await thingsServicedBy(c.env.DB, me.providerId!)).filter((thing) => accessFor(me, { thing }, null).view === "provider"); // providerId set: worksForProvider checked it above
  // ponytail: every home on one page. Add paging when a provider passes a few hundred homes.
  const { results: homes } = await c.env.DB.prepare(
    "SELECT id, label, owner_person_id, created_at FROM places WHERE created_by_provider_id = ? ORDER BY created_at DESC, rowid DESC",
  )
    .bind(me.providerId)
    .all<{ id: string; label: string | null; owner_person_id: string | null; created_at: number }>();

  const timeZone = viewerTimeZone(c);
  const now = Date.now();
  const due = dueSoon(things, now);
  const systemsAt = new Map<string, ThingRecord[]>();
  for (const thing of things) systemsAt.set(thing.place_id, [...(systemsAt.get(thing.place_id) ?? []), thing]);
  const name = provider?.name ?? "Your provider";

  return c.html(
    <Layout title={name}>
      <h1>{name}</h1>

      <h2>Due in the next 60 days</h2>
      {due.length === 0 ? <p>Nothing is due in the next 60 days.</p> : null}
      <ul>
        {due.map(({ thing, at, what }) => (
          <li class={at < now ? "warn" : undefined}>
            <a href={`/s/${thing.id}`}>
              {thing.name}, {thing.place_label || "home without a name"}
            </a>
            :{" "}
            {what === "warranty"
              ? `warranty registration ${at < now ? "was due" : "due"} by ${formatDate(at, timeZone, false)}`
              : `tune-up ${at < now ? "was due" : "due"} in ${formatMonth(at, timeZone)}`}
          </li>
        ))}
      </ul>

      <h2>Homes</h2>
      {homes.length === 0 ? <p>No homes yet. Tap a blank tag to set up the first system.</p> : null}
      {homes.map((home) => (
        <div class="entry">
          <p>
            <strong>{home.label || `Home added ${formatDate(home.created_at, timeZone, false)}`}</strong>
          </p>
          <p>
            {(systemsAt.get(home.id) ?? []).map((thing, i) => (
              <>
                {i ? ", " : ""}
                <a href={`/s/${thing.id}`}>{thing.name}</a>
              </>
            ))}
          </p>
          {home.owner_person_id ? (
            <p class="ok">Claimed by the homeowner.</p>
          ) : (
            <form method="post" action={`/places/${home.id}/invite`}>
              <label>
                Homeowner's email (optional)
                <input type="email" name="email" maxlength={254} autocomplete="off" />
              </label>
              <button type="submit">Invite the homeowner</button>
            </form>
          )}
        </div>
      ))}

      <p class="hint">
        Signed in as {me.email}. <a href={signInLink("/provider")}>Sign out</a>
      </p>
    </Layout>,
  );
});
