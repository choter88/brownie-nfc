// Handing a home to its owner (spec sections 8.2 step 8 and 8.4): the handoff page a tech shows
// after setup, the invite email, and the page where the homeowner claims the home.

import { Hono } from "hono";
import type { Context } from "hono";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { looksAfterHome } from "../access";
import { sendEmail } from "../email";
import type { AppEnv } from "../env";
import { ProviderHeader, logoPath } from "../pages/brand";
import { APP_NAME, Layout, Stopped } from "../pages/layout";
import { normalizeEmail } from "../signin/codes";
import { signInLink } from "../signin/routes";
import { signedIn, type SignedIn } from "../signin/session";
import {
  INVITE_DAYS,
  claimInvite,
  createInvite,
  findInvite,
  giftWording,
  inviteProblem,
  markInviteSent,
  tagsOnYour,
  type Invite,
} from "./invites";

export const handoffRoutes = new Hono<AppEnv>();

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const origin = (c: Context<AppEnv>) => new URL(c.req.url).origin;

/** Emails an invite's link to the homeowner. True when the email was handed over for delivery. */
async function emailInvite(c: Context<AppEnv>, invite: Invite, token: string, to: string): Promise<boolean> {
  const link = `${origin(c)}/claim/${token}`;
  const gift = giftWording(invite.kinds);
  const logo = logoPath(invite.provider_logo);
  const note = `This link works once, for ${INVITE_DAYS} days. If you were not expecting it, you can ignore this email.`;
  const html = await (
    <div style="font: 16px/1.5 system-ui, sans-serif; max-width: 32rem">
      <p>{logo ? <img src={origin(c) + logo} alt={invite.provider_name} height="56" /> : <strong>{invite.provider_name}</strong>}</p>
      <p>{gift}</p>
      <p>
        <a href={link}>See your home's systems</a>
      </p>
      <p>{note}</p>
      <p style="font-size: 13px">Maintained with {APP_NAME}</p>
    </div>
  );
  const sent = await sendEmail(c.env, {
    to,
    subject: `${invite.provider_name} put ${tagsOnYour(invite.kinds)}`,
    text: `${gift}\n\nSee your home's systems:\n${link}\n\n${note}\n\n${invite.provider_name}, maintained with ${APP_NAME}`,
    html: html.toString(),
    replyTo: invite.provider_email,
  });
  if (sent) await markInviteSent(c.env.DB, invite.token_hash, to);
  return sent;
}

/**
 * Makes a new invite for a home, emails it when an address is given, and returns the address of
 * its handoff page. Setup and the invite action both start a handoff this way.
 */
export async function startHandoff(c: Context<AppEnv>, placeId: string, personId: string, email: string | null): Promise<string> {
  const token = await createInvite(c.env.DB, placeId, personId);
  if (!email) return `/handoff/${token}`;
  const invite = await findInvite(c.env.DB, token);
  return invite && (await emailInvite(c, invite, token, email)) ? `/handoff/${token}` : `/handoff/${token}?unsent=1`;
}

/** A link that does not exist, and a page someone may not see, look the same. */
function noSuchLink(c: Context<AppEnv>) {
  return c.html(
    <Stopped title="This link does not work.">
      <p>Ask your service provider to send you a new one.</p>
      <p>If you sent this invite yourself, send a new one from your provider page.</p>
    </Stopped>,
    404,
  );
}

function HandoffPage(props: { invite: Invite; token: string; origin: string; unsent?: boolean; error?: string; typed?: string }) {
  const { invite, token } = props;
  const claimed = inviteProblem(invite) === "used";
  return (
    <Layout title="Hand it to the homeowner">
      <h1>Hand it to the homeowner</h1>
      <p>
        {invite.place_label || "This home"}: {invite.kinds.join(", ")}
      </p>
      {claimed ? (
        <p class="ok">The homeowner has claimed this home. There is nothing more to do.</p>
      ) : (
        <>
          {invite.sent_to_email ? <p class="ok">Invite emailed to {invite.sent_to_email}.</p> : null}
          {props.unsent ? <p class="warn">The invite email could not be sent. Check the address and send it again, or show the code below.</p> : null}
          {props.error ? <p class="warn">{props.error}</p> : null}
          <p>Ask the homeowner to scan this code with their phone camera.</p>
          <div class="qr">{raw(renderSVG(`${props.origin}/claim/${token}`, { ecc: "M", border: 2 }))}</div>
          <p>{giftWording(invite.kinds)}</p>
          <form method="post" action={`/handoff/${token}/email`}>
            <label>
              Homeowner's email
              <input type="email" name="email" value={props.typed ?? ""} maxlength={254} autocomplete="off" required />
            </label>
            <button type="submit">{invite.sent_to_email ? "Email it again" : "Email it instead"}</button>
          </form>
        </>
      )}
      <p>
        <a class="button" href={invite.newest_thing_id ? `/s/${invite.newest_thing_id}` : "/"}>
          {claimed || invite.sent_to_email ? "Done" : "Skip"}
        </a>
      </p>
    </Layout>
  );
}

/** The invite behind a handoff address, for a member of the provider that looks after the home. Otherwise null. */
async function loadHandoff(c: Context<AppEnv>): Promise<{ invite: Invite; token: string; me: SignedIn } | null> {
  const token = c.req.param("token")!;
  const invite = await findInvite(c.env.DB, token);
  const me = await signedIn(c);
  // ponytail: an expired invite's handoff page reads as a dead link. A new invite replaces it.
  if (!invite || !me || !looksAfterHome(me, invite) || inviteProblem(invite) === "expired") return null;
  return { invite, token, me };
}

handoffRoutes.get("/handoff/:token", async (c) => {
  const loaded = await loadHandoff(c);
  if (!loaded) return noSuchLink(c);
  return c.html(<HandoffPage invite={loaded.invite} token={loaded.token} origin={origin(c)} unsent={c.req.query("unsent") === "1"} />);
});

handoffRoutes.post("/handoff/:token/email", async (c) => {
  const loaded = await loadHandoff(c);
  if (!loaded || inviteProblem(loaded.invite)) return noSuchLink(c);
  const { invite, token, me } = loaded;

  const typed = text((await c.req.parseBody()).email);
  const email = normalizeEmail(typed);
  if (!email) {
    return c.html(
      <HandoffPage invite={invite} token={token} origin={origin(c)} typed={typed} error="Enter a full email address, like name@example.com." />,
      400,
    );
  }
  // An invite that already went to one address is never sent on to a different one, because the
  // first address would keep a working link. A new invite replaces it, which cancels the old link.
  if (invite.sent_to_email && invite.sent_to_email !== email) {
    return c.redirect(await startHandoff(c, invite.place_id, me.personId, email), 303);
  }
  // ponytail: no cap on invite emails. Only a provider's own members reach this. Add a cap per
  // home when providers can sign themselves up.
  const sent = await emailInvite(c, invite, token, email);
  return c.redirect(sent ? `/handoff/${token}` : `/handoff/${token}?unsent=1`, 303);
});

// Spec section 9: a member of the provider that created a home makes an invite for it, as a code
// to scan, and by email when an address is given. The office page's invite button posts here.
handoffRoutes.post("/places/:id/invite", async (c) => {
  const me = await signedIn(c);
  const place = await c.env.DB.prepare("SELECT id, owner_person_id, created_by_provider_id FROM places WHERE id = ?")
    .bind(c.req.param("id"))
    .first<{ id: string; owner_person_id: string | null; created_by_provider_id: string }>();
  if (!me || !place || !looksAfterHome(me, place)) {
    return c.html(
      <Stopped title="You cannot invite anyone to this home.">
        <p>Only the provider that set it up can.</p>
      </Stopped>,
      403,
    );
  }
  if (place.owner_person_id) {
    return c.html(
      <Stopped title="This home already has an owner.">
        <p>Its owner can already see it, so no invite is needed.</p>
      </Stopped>,
      409,
    );
  }
  const typed = text((await c.req.parseBody()).email);
  const email = typed ? normalizeEmail(typed) : null;
  if (typed && !email) {
    return c.html(
      <Stopped title="That email address is not complete.">
        <p>Go back and enter a full address, like name@example.com.</p>
      </Stopped>,
      400,
    );
  }
  return c.redirect(await startHandoff(c, place.id, me.personId, email), 303);
});

function ClaimPage(props: { invite: Invite; token: string; me: SignedIn | null }) {
  const { invite, me } = props;
  const here = `/claim/${props.token}`;
  return (
    <Layout title="Is this your home?">
      <ProviderHeader name={invite.provider_name} logo={invite.provider_logo} />
      <h1>Is this your home?</h1>
      <p>
        {invite.provider_name} put {tagsOnYour(invite.kinds)}.
      </p>
      {looksAfterHome(me, invite) ? (
        <p class="warn">
          You are signed in as a member of {invite.provider_name}, and a provider cannot own a home it looks after. Sign out, then open this
          link again as the homeowner.
        </p>
      ) : (
        <form method="post" action={here}>
          <button type="submit">This is my home</button>
        </form>
      )}
      {me ? (
        <p class="hint">
          Signed in as {me.email}. <a href={signInLink(here)}>Sign out</a>
        </p>
      ) : (
        <p class="hint">Next, you sign in with a code we email you.</p>
      )}
      <p class="hint">Maintained with {APP_NAME}</p>
    </Layout>
  );
}

/** The page for a claim link that cannot be used. The invite's owner is sent to their systems instead. */
function cannotUse(c: Context<AppEnv>, invite: Invite | null, me: SignedIn | null) {
  if (!invite) return noSuchLink(c);
  if (inviteProblem(invite) === "expired") {
    return c.html(
      <Stopped title="This link has expired.">
        <p>Ask {invite.provider_name} to send you a new one.</p>
      </Stopped>,
      410,
    );
  }
  if (me && invite.claimed_by_person_id === me.personId) return c.redirect("/home", 302);
  return c.html(
    <Stopped title="This link has already been used.">
      <p>If this is your home, sign in with the email address you used before.</p>
      {me ? null : (
        <p>
          <a class="button" href={signInLink("/home")}>
            Sign in
          </a>
        </p>
      )}
    </Stopped>,
    410,
  );
}

handoffRoutes.get("/claim/:token", async (c) => {
  const token = c.req.param("token");
  const me = await signedIn(c);
  const invite = await findInvite(c.env.DB, token);
  if (!invite || inviteProblem(invite)) return cannotUse(c, invite, me);
  return c.html(<ClaimPage invite={invite} token={token} me={me} />);
});

// Opening the link changes nothing, because email scanners open links on their own. Only this
// press, by a signed-in person, claims the home.
handoffRoutes.post("/claim/:token", async (c) => {
  const token = c.req.param("token");
  const me = await signedIn(c);
  const invite = await findInvite(c.env.DB, token);
  if (!invite || inviteProblem(invite)) return cannotUse(c, invite, me);
  // Sign-in comes back to the claim page, where the button is pressed once more.
  if (!me) return c.redirect(signInLink(`/claim/${token}`), 303);
  if (looksAfterHome(me, invite)) return c.html(<ClaimPage invite={invite} token={token} me={me} />, 403);
  if (await claimInvite(c.env.DB, invite, me.personId)) return c.redirect("/home", 303);
  // Someone else claimed it in the same moment.
  return cannotUse(c, await findInvite(c.env.DB, token), me);
});
