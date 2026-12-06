// Demo controls (demo spec section 18): one press signs this browser in as one of the demo's three
// people. The page lives beside the tag simulator, behind the same admin token, and like the
// simulator it never exists in production.

import { Hono } from "hono";
import { raw } from "hono/html";
import { renderSVG } from "uqr";
import { randomToken, sha256Hex } from "../bytes";
import type { AppEnv, Bindings } from "../env";
import { Layout, Stopped } from "../pages/layout";
import { addSession, signedIn } from "../signin/session";
import { adminCookieValue, forbidden, isUnlocked, onlyInTestEnv, UnlockPage, unlockThisBrowser } from "../tags/simulator";
import { DEMO_PEOPLE, isDemoRole, type DemoRole } from "./people";

export const demoRoutes = new Hono<AppEnv>();

// The simulator's own guard already covers /sim/*. It is repeated here so these routes stay out of
// production even if they are ever mounted without the simulator.
demoRoutes.use("/sim/*", onlyInTestEnv);

const ROLES = Object.keys(DEMO_PEOPLE) as DemoRole[];

demoRoutes.get("/sim/roles", async (c) => {
  if (!(await isUnlocked(c))) return c.html(<UnlockPage />);

  const me = await signedIn(c);
  const now = ROLES.find((role) => DEMO_PEOPLE[role].personId === me?.personId);
  const { results } = await c.env.DB.prepare("SELECT id FROM people WHERE id IN (?, ?, ?)")
    .bind(...ROLES.map((role) => DEMO_PEOPLE[role].personId))
    .all<{ id: string }>();
  const loaded = new Set(results.map((row) => row.id));
  const button = (role: DemoRole) => (
    <form method="post" action={`/sim/roles/${role}`}>
      <button type="submit" disabled={!loaded.has(DEMO_PEOPLE[role].personId)}>
        {DEMO_PEOPLE[role].label}
      </button>
    </form>
  );

  return c.html(
    <Layout title="Demo controls">
      <h1>Demo controls</h1>
      {now ? (
        <p class="now">
          This device is the <strong>{DEMO_PEOPLE[now].label}</strong>.
        </p>
      ) : (
        <p class="now">This device is not signed in as a demo person.</p>
      )}
      <p>Press one to sign this device in. Nothing is typed, and no other device is signed out.</p>
      <div class="actions">
        {button("tech")}
        {button("homeowner")}
      </div>
      <h2>For the laptop</h2>
      {button("office")}
      {loaded.size < ROLES.length ? <p class="warn">A greyed-out person is not in this database yet.</p> : null}
      <h2>Another device</h2>
      <form method="post" action="/sim/devices">
        <button type="submit">Show a code for a phone</button>
      </form>
      <p>
        <a href="/sim">Tag simulator</a>
      </p>
    </Layout>,
  );
});

demoRoutes.post("/sim/roles/:role", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);
  const role = c.req.param("role");
  if (!isDemoRole(role)) return c.notFound();

  const { personId } = DEMO_PEOPLE[role];
  const person = await c.env.DB.prepare("SELECT id FROM people WHERE id = ?").bind(personId).first();
  if (!person) return c.notFound();

  await addSession(c, personId);
  console.log(JSON.stringify({ event: "demo_sign_in", role }));
  return c.redirect("/sim/roles", 303);
});

// A one-time code that unlocks demo controls on another device, shown as a QR code.
// ponytail: the codes share the login_codes table, under a name no email address can have, so there
// is no database change. Give them their own table if they are ever needed outside the demo.
const DEVICE_CODE = "demo-device";
const DEVICE_CODE_MINUTES = 5;

/** Tied to the admin token in use, so replacing the token also ends any code still on a screen. */
const deviceCodeHash = async (env: Bindings, token: string) => sha256Hex(`${token}:${await adminCookieValue(env)}`);

function DeadCode() {
  return (
    <Stopped title="This code no longer works">
      <p>Each code works once, within five minutes. Make a new one from demo controls on a device that is already unlocked.</p>
    </Stopped>
  );
}

demoRoutes.post("/sim/devices", async (c) => {
  if (!(await isUnlocked(c))) return forbidden(c);

  const token = randomToken();
  const now = Date.now();
  await c.env.DB.batch([
    // Old codes can never work again, so each new one clears them out.
    c.env.DB.prepare("DELETE FROM login_codes WHERE email = ? AND expires_at <= ?").bind(DEVICE_CODE, now),
    c.env.DB.prepare("INSERT INTO login_codes (id, email, code_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)").bind(
      crypto.randomUUID(),
      DEVICE_CODE,
      await deviceCodeHash(c.env, token),
      now,
      now + DEVICE_CODE_MINUTES * 60_000,
    ),
  ]);
  const link = `${new URL(c.req.url).origin}/sim/join/${token}`;

  return c.html(
    <Layout title="Code for another device">
      <h1>Code for another device</h1>
      <p>Scan this with the phone's camera and open the link. It unlocks demo controls on that phone.</p>
      <p>It works once, within {DEVICE_CODE_MINUTES} minutes. After that, or for another device, make a new one.</p>
      <div class="qr">{raw(renderSVG(link, { ecc: "M", border: 2 }))}</div>
      <p class="link">{link}</p>
      <p>
        <a href="/sim/roles">Back to demo controls</a>
      </p>
    </Layout>,
  );
});

// Opening the link only shows a button. A camera app or a message preview that fetches the link
// cannot use the code up.
demoRoutes.get("/sim/join/:token", async (c) => {
  const token = c.req.param("token");
  const live = await c.env.DB.prepare(
    "SELECT 1 FROM login_codes WHERE email = ? AND code_hash = ? AND used_at IS NULL AND expires_at > ?",
  )
    .bind(DEVICE_CODE, await deviceCodeHash(c.env, token), Date.now())
    .first();
  if (!live) return c.html(<DeadCode />, 410);

  return c.html(
    <Layout title="Use this device for the demo">
      <h1>Use this device for the demo?</h1>
      <p>This unlocks demo controls on this device for seven days.</p>
      <form method="post" action={`/sim/join/${token}`}>
        <button type="submit">Unlock this device</button>
      </form>
    </Layout>,
  );
});

demoRoutes.post("/sim/join/:token", async (c) => {
  const now = Date.now();
  // One statement marks the code used and says whether it was still good, so two devices cannot both use it.
  const used = await c.env.DB.prepare(
    "UPDATE login_codes SET used_at = ?1 WHERE email = ?2 AND code_hash = ?3 AND used_at IS NULL AND expires_at > ?1 RETURNING id",
  )
    .bind(now, DEVICE_CODE, await deviceCodeHash(c.env, c.req.param("token")))
    .first();
  if (!used) return c.html(<DeadCode />, 410);

  await unlockThisBrowser(c);
  console.log(JSON.stringify({ event: "demo_device_unlocked" }));
  return c.redirect("/sim/roles", 303);
});
