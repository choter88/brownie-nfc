// The homeowner's page (spec section 8.4, step 4): one card per system in the homes they own.

import { Hono } from "hono";
import { accessFor } from "../access";
import type { AppEnv } from "../env";
import { ProviderHeader } from "../pages/brand";
import { formatDate, viewerTimeZone } from "../pages/format";
import { APP_NAME, Layout } from "../pages/layout";
import { signInLink } from "../signin/routes";
import { signedIn } from "../signin/session";
import { DueLine, RequestSent } from "./system";
import { thingsOwnedBy, type ThingRecord } from "./things";

export const homeRoutes = new Hono<AppEnv>();

function SystemCard(props: { thing: ThingRecord; timeZone: string }) {
  const { thing, timeZone } = props;
  const model = [thing.details.manufacturer, thing.details.model].filter(Boolean).join(" ");
  return (
    <div class="entry">
      <h3>
        <a href={`/s/${thing.id}`}>{thing.name}</a>
      </h3>
      <a href={`/s/${thing.id}`}>
        <img class="unit" src={`/photo/${thing.unit_photo_id}`} alt={`The ${thing.kind_name.toLowerCase()}`} />
      </a>
      {model ? <p>{model}</p> : null}
      <p>{thing.last_visit_at ? `Last visit: ${formatDate(thing.last_visit_at, timeZone, false)}` : "No visits yet."}</p>
      <DueLine thing={thing} timeZone={timeZone} />
      {thing.service_provider_name ? <p>Looked after by {thing.service_provider_name}.</p> : null}
      <RequestSent thing={thing} timeZone={timeZone} />
      <div class="actions">
        <a class="button" href={`/s/${thing.id}/request`}>
          Request service
        </a>
      </div>
    </div>
  );
}

homeRoutes.get("/home", async (c) => {
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink("/home"), 302);

  // The query picks this person's homes. The access rules still have the last word.
  const things = (await thingsOwnedBy(c.env.DB, me.personId)).filter((thing) => accessFor(me, { thing }, null).view === "owner");
  const timeZone = viewerTimeZone(c);
  // The logo leads the page only when one provider looks after everything on it.
  const oneProvider = new Set(things.map((thing) => thing.service_provider_id)).size === 1 ? things[0] : null;

  return c.html(
    <Layout title="Your systems">
      {oneProvider ? <ProviderHeader name={oneProvider.service_provider_name} logo={oneProvider.service_provider_logo} /> : null}
      <h1>Your systems</h1>
      {things.length === 0 ? <p>No home is linked to {me.email} yet. Ask your service provider to send you an invite.</p> : null}
      {things.map((thing, i) => (
        <>
          {thing.place_id !== things[i - 1]?.place_id ? <h2>{thing.place_label || "Your home"}</h2> : null}
          <SystemCard thing={thing} timeZone={timeZone} />
        </>
      ))}
      <p class="hint">
        Signed in as {me.email}. <a href={signInLink("/home")}>Sign out</a>
      </p>
      <p class="hint">Maintained with {APP_NAME}</p>
    </Layout>,
  );
});
