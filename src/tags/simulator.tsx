// The tag simulator (spec section 5.8). It plays the role of the chip: it keeps a read counter,
// signs links with the tag's slot 1 key, and shows each link as a button and as a QR code.
// It never exists in production.

import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { bytesToHex, hexToBytes, sha256Hex, timingSafeEqual } from "../bytes";
import { setAppCookie } from "../cookies";
import { isTestEnv, type AppEnv, type Bindings } from "../env";
import { Layout } from "../pages/layout";
import { deriveTagKey } from "./keys";
import { formatTagLink, parseTagLink } from "./link";
import { registerTag } from "./registry";
import { expectedMac } from "./sun";

// Real NXP chips start with 04, so a simulated UID can never collide with a real one.
const SIM_UID_PREFIX = "FF";
const ADMIN_COOKIE = "admin";
const encoder = new TextEncoder();

export async function createSimTag(env: Bindings): Promise<string> {
  const uid = SIM_UID_PREFIX + bytesToHex(crypto.getRandomValues(new Uint8Array(6)));
  await registerTag(env.DB, uid, 0, "simulated");
  await env.DB.prepare("INSERT INTO sim_tags (uid, counter) VALUES (?, 0)").bind(uid).run();
  return uid;
}

/** Counts one read on the simulated chip and returns the link the chip would emit. */
export async function simulateTap(env: Bindings, base: string, uid: string): Promise<string | null> {
  const row = await env.DB.prepare("UPDATE sim_tags SET counter = counter + 1 WHERE uid = ? RETURNING counter")
    .bind(uid)
    .first<{ counter: number }>();
  if (!row) return null;

  const uidBytes = hexToBytes(uid);
  const key = await deriveTagKey(env, 0, uidBytes, 1);
  const mac = await expectedMac(key, uidBytes, row.counter);
  return formatTagLink(base, uid, row.counter, bytesToHex(mac));
}

/** What the admin cookie holds once unlocked. Not the token itself. */
export async function adminCookieValue(env: Bindings): Promise<string | null> {
  return env.ADMIN_TOKEN ? sha256Hex(`sim:${env.ADMIN_TOKEN}`) : null;
}

export async function isUnlocked(c: Context<AppEnv>): Promise<boolean> {
  const expected = await adminCookieValue(c.env);
  const got = getCookie(c, ADMIN_COOKIE);
  if (!expected || !got) return false;
  return timingSafeEqual(encoder.encode(got), encoder.encode(expected));
}

export function UnlockPage(props: { wrong?: boolean }) {
  return (
    <Layout title="Tag simulator">
      <h1>Tag simulator</h1>
      {props.wrong ? <p class="warn">That token is not right. Check it and try again.</p> : null}
      <form method="post" action="/sim/unlock">
        <p>
          <label>
            Admin token
            <input type="password" name="token" autocomplete="off" required />
          </label>
        </p>
        <button type="submit">Unlock</button>
      </form>
    </Layout>
  );
}

export function forbidden(c: Context<AppEnv>) {
  return c.html(<UnlockPage />, 403);
}

// Seven days, so a device unlocked the night before a demo is still unlocked at the meeting.
const UNLOCK_SECONDS = 7 * 24 * 60 * 60;

/** Marks this browser as unlocked. The caller has already checked the admin token or a one-time device code. */
export async function unlockThisBrowser(c: Context<AppEnv>): Promise<void> {
  setAppCookie(c, ADMIN_COOKIE, (await adminCookieValue(c.env))!, UNLOCK_SECONDS, "/sim");
}

export const simRoutes = new Hono<AppEnv>();

// The simulator exists only in local and demo.
export const onlyInTestEnv = async (c: Context<AppEnv>, next: () => Promise<void>) => {
  if (!isTestEnv(c.env)) return c.notFound();
  await next();
};
simRoutes.use("/sim", onlyInTestEnv);
simRoutes.use("/sim/*", onlyInTestEnv);

simRoutes.post("/sim/unlock", async (c) => {
  const body = await c.req.parseBody();
  const token = typeof body.token === "string" ? body.token : "";

  // Hashing both sides first makes the comparison fixed length whatever was typed.
  const right =
    !!c.env.ADMIN_TOKEN &&
    timingSafeEqual(encoder.encode(await sha256Hex(token)), encoder.encode(await sha256Hex(c.env.ADMIN_TOKEN)));
  if (!right) return c.html(<UnlockPage wrong />, 403);

  await unlockThisBrowser(c);
  return c.redirect("/sim", 303);
});

simRoutes.get("/sim", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const { results } = await c.env.DB.prepare(
    "SELECT t.uid, t.status, t.last_counter, s.counter FROM sim_tags s JOIN tags t ON t.uid = s.uid ORDER BY t.created_at DESC, t.rowid DESC",
  ).all<{ uid: string; status: string; last_counter: number; counter: number }>();

  return c.html(
    <Layout title="Tag simulator">
      <h1>Tag simulator</h1>
      <p>
        <a class="button" href="/sim/roles">
          Demo controls
        </a>
      </p>
      <p>Each row is a simulated chip. "Tap" makes the next signed link, as a real chip would.</p>
      <form method="post" action="/sim/tags">
        <button type="submit">New blank tag</button>
      </form>
      <table>
        <thead>
          <tr>
            <th>Tag</th>
            <th>Status</th>
            <th>Chip count</th>
            <th>Last accepted</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {results.map((tag) => (
            <tr>
              <td class="link">{tag.uid}</td>
              <td>{tag.status}</td>
              <td>{tag.counter}</td>
              <td>{tag.last_counter}</td>
              <td>
                <form method="post" action={`/sim/tags/${tag.uid}/tap`}>
                  <button type="submit">Tap</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Layout>,
  );
});

simRoutes.post("/sim/tags", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);
  await createSimTag(c.env);
  return c.redirect("/sim", 303);
});

function tagLinkBase(c: Context<AppEnv>): string {
  return c.env.TAG_LINK_BASE || new URL(c.req.url).origin;
}

// Tap counts one read, then sends the browser to a plain page for that link. Going back or
// reloading then shows the same link again instead of submitting the Tap button a second time.
simRoutes.post("/sim/tags/:uid/tap", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);

  const uid = c.req.param("uid").toUpperCase();
  const link = await simulateTap(c.env, tagLinkBase(c), uid);
  if (!link) return c.notFound();

  return c.redirect(`/sim/tags/${uid}/link${new URL(link).search}`, 303);
});

simRoutes.get("/sim/tags/:uid/link", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const parsed = parseTagLink(c.req.param("uid"), new URL(c.req.url).searchParams);
  if (!parsed || parsed.counter === undefined || parsed.mac === undefined) return c.notFound();
  const link = formatTagLink(tagLinkBase(c), parsed.uid, parsed.counter, parsed.mac);

  return c.html(
    <Layout title="Simulated tap">
      <h1>Simulated tap</h1>
      <p>Scan this with a phone camera, or open the link on this device. It works once.</p>
      <p>Going back or reloading shows this same link. For a new one, press Tap in the simulator.</p>
      <div class="qr">{raw(renderSVG(link, { ecc: "M", border: 2 }))}</div>
      <p class="link">{link}</p>
      <p>
        <a class="button" href={link}>
          Open tap link
        </a>
      </p>
      <p>
        <a href="/sim">Back to the simulator</a>
      </p>
    </Layout>,
  );
});
