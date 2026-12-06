import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import app from "../src/index";
import { DEMO_PEOPLE } from "../src/demo/people";
import { Browser } from "./browser";
import { addProvider } from "./seed";

/** A browser that has typed the admin token. */
async function unlocked(): Promise<Browser> {
  const browser = new Browser();
  const res = await browser.post("/sim/unlock", { token: "test-admin-token" });
  expect(res.status).toBe(303);
  return browser;
}

const formPost = (origin: string, cookie?: string): RequestInit => ({
  method: "POST",
  body: new URLSearchParams({}),
  headers: { origin, "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}) },
});

/** Every environment that is not local or demo. */
const NOT_TEST = [{ ...env, ENV: "production" }, { ...env, ENV: "prod" }, { ...env, ENV: undefined }] as unknown as (typeof env)[];

const sessionsOf = async (personId: string) =>
  (await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE person_id = ?").bind(personId).first<{ n: number }>())!.n;

beforeAll(async () => {
  // The tech and the homeowner are loaded. The office is left out, to show what a missing person looks like.
  const providerId = await addProvider("Demo Heating & Air");
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, 'demo-tech@example.com', 'Demo tech', ?)").bind(
      DEMO_PEOPLE.tech.personId,
      now,
    ),
    env.DB.prepare("INSERT INTO people (id, email, name, created_at) VALUES (?, 'demo-home@example.com', 'Demo homeowner', ?)").bind(
      DEMO_PEOPLE.homeowner.personId,
      now,
    ),
    env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES (?, ?, 'tech', ?)").bind(
      providerId,
      DEMO_PEOPLE.tech.personId,
      now,
    ),
  ]);
});

describe("demo sign-in (demo spec section 18)", () => {
  it("does not exist in production, even for a browser that holds the admin unlock", async () => {
    const admin = `admin=${(await unlocked()).cookies.get("admin")}`;
    for (const bad of NOT_TEST) {
      expect((await app.request("https://example.com/sim/roles", { headers: { cookie: admin } }, bad)).status).toBe(404);
      const press = await app.request("https://example.com/sim/roles/tech", formPost("https://example.com", admin), bad);
      expect(press.status).toBe(404);
      expect(press.headers.get("set-cookie")).toBeNull();
    }
  });

  it("asks for the admin token before showing anything, and refuses a press without it", async () => {
    const browser = new Browser();
    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("Admin token");
    expect(page).not.toContain("Demo controls");
    const res = await browser.post("/sim/roles/tech", {});
    expect(res.status).toBe(403);
    expect(browser.cookies.has("sid")).toBe(false);
  });

  it("signs this browser in as the tech with one press, and says so in large type", async () => {
    const browser = await unlocked();
    expect(await (await browser.get("/sim")).text()).toContain('href="/sim/roles"');

    const res = await browser.post("/sim/roles/tech", {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/sim/roles");

    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("This device is the <strong>Tech</strong>.");
    expect(page).toContain('<footer class="who">Tech, Demo Heating &amp; Air</footer>');
    // The rest of the site now treats this browser as the tech.
    expect((await browser.get("/")).headers.get("location")).toBe("/provider");
  });

  it("switches the same browser to the homeowner, and leaves other devices signed in", async () => {
    const phone = await unlocked();
    const laptop = await unlocked();
    await laptop.post("/sim/roles/tech", {});
    const before = await sessionsOf(DEMO_PEOPLE.tech.personId);

    await phone.post("/sim/roles/tech", {});
    expect(await sessionsOf(DEMO_PEOPLE.tech.personId)).toBe(before + 1);

    await phone.post("/sim/roles/homeowner", {});
    // Only the phone's own earlier session is gone.
    expect(await sessionsOf(DEMO_PEOPLE.tech.personId)).toBe(before);
    expect(await (await phone.get("/sim/roles")).text()).toContain("This device is the <strong>Homeowner</strong>.");
    expect((await phone.get("/")).headers.get("location")).toBe("/home");

    expect(await (await laptop.get("/sim/roles")).text()).toContain("This device is the <strong>Tech</strong>.");
  });

  it("refuses a role that is not one of the three, and a person who is not in this database", async () => {
    const browser = await unlocked();
    for (const role of ["admin", "constructor", "__proto__", "office"]) {
      expect((await browser.post(`/sim/roles/${role}`, {})).status).toBe(404);
    }
    expect(browser.cookies.has("sid")).toBe(false);
    const page = await (await browser.get("/sim/roles")).text();
    expect(page).toContain("This device is not signed in as a demo person.");
    expect(page).toContain("is not in this database yet");
  });
});
