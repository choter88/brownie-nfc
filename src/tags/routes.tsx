// Tap and QR entry (spec section 5.4), plus a temporary status page for blank tags.

import { Hono } from "hono";
import type { Context } from "hono";
import { hexToBytes } from "../bytes";
import type { AppEnv } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { parseTagLink } from "./link";
import { issueTapPass, readTapPass } from "./pass";
import { acceptCounter, getTag } from "./registry";
import { verifyMac } from "./sun";

export const tagRoutes = new Hono<AppEnv>();

function notActive(c: Context<AppEnv>) {
  return c.html(
    <Layout title="Tag not active">
      <h1>This tag is not active.</h1>
    </Layout>,
    404,
  );
}

/** Spec section 11: at most 30 taps a minute from one address. The limit itself is set in wrangler.jsonc. */
async function tapAllowed(c: Context<AppEnv>): Promise<boolean> {
  const address = c.req.header("cf-connecting-ip") ?? "unknown";
  return (await c.env.TAP_LIMITER.limit({ key: address })).success;
}

/** True only for a link whose signature is right and whose counter has not been seen. */
async function isFreshTap(
  c: Context<AppEnv>,
  uid: string,
  keyVersion: number,
  counter: number,
  mac: string,
): Promise<boolean> {
  try {
    const uidBytes = hexToBytes(uid);
    const key = await deriveTagKey(c.env, keyVersion, uidBytes, 1);
    if (!(await verifyMac(key, uidBytes, counter, hexToBytes(mac)))) {
      console.log(JSON.stringify({ event: "tap_bad_signature", uid, counter }));
      return false;
    }
    if (!(await acceptCounter(c.env.DB, uid, counter))) {
      console.log(JSON.stringify({ event: "tap_stale_counter", uid, counter }));
      return false;
    }
    return true;
  } catch (error) {
    console.error(JSON.stringify({ event: "tap_check_failed", uid, message: String(error) }));
    return false;
  }
}

tagRoutes.get("/1/:uid", async (c) => {
  if (!(await tapAllowed(c))) {
    return c.html(
      <Layout title="Too many taps">
        <h1>Too many taps</h1>
        <p>This connection has tapped too many times in a minute. Wait a moment, then tap again.</p>
      </Layout>,
      429,
    );
  }

  const link = parseTagLink(c.req.param("uid"), new URL(c.req.url).searchParams);
  if (!link) {
    console.log(JSON.stringify({ event: "tap_malformed_link" }));
    return notActive(c);
  }

  const tag = await getTag(c.env.DB, link.uid);
  if (!tag) {
    console.log(JSON.stringify({ event: "tap_unknown_tag", uid: link.uid }));
    return notActive(c);
  }
  if (tag.status === "retired") {
    console.log(JSON.stringify({ event: "tap_retired_tag", uid: link.uid }));
    return notActive(c);
  }

  // A bad or missing signature is never an error. The visit just carries no pass.
  if (link.counter !== undefined && link.mac !== undefined) {
    if (await isFreshTap(c, link.uid, tag.key_version, link.counter, link.mac)) {
      try {
        await issueTapPass(c, link.uid, link.counter);
      } catch (error) {
        // The counter is already used up, so the visit carries no pass but still lands on the right page.
        console.error(JSON.stringify({ event: "tap_pass_failed", uid: link.uid, message: String(error) }));
      }
    }
  }

  // Redirecting to a clean address means a reload does not resubmit the signed link.
  const target = tag.status === "active" && tag.thing_id ? `/s/${tag.thing_id}` : `/setup/${link.uid}`;
  return c.redirect(target, 302);
});

// Temporary. Phase 2 replaces this page with the real setup screen.
tagRoutes.get("/setup/:uid", async (c) => {
  const uid = c.req.param("uid").toUpperCase();
  const tag = await getTag(c.env.DB, uid);
  if (!tag || tag.status !== "blank") return notActive(c);

  const pass = await readTapPass(c, uid);
  return c.html(
    <Layout title="Tag not set up yet">
      <h1>This tag is not set up yet.</h1>
      {pass ? (
        <p class="ok">Verified tap. Counter {pass.counter}.</p>
      ) : (
        <p class="warn">Not a verified tap. Tap the tag to verify.</p>
      )}
    </Layout>,
  );
});
