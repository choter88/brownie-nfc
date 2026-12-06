// Demo controls (demo spec section 18): one press signs this browser in as one of the demo's three
// people. The page lives beside the tag simulator, behind the same admin token, and like the
// simulator it never exists in production.

import { Hono } from "hono";
import type { AppEnv } from "../env";
import { Layout } from "../pages/layout";
import { addSession, signedIn } from "../signin/session";
import { forbidden, isUnlocked, onlyInTestEnv, UnlockPage } from "../tags/simulator";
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
