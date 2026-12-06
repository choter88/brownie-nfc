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

describe("unlocking another device with a one-time code (demo spec section 18)", () => {
  /** Makes a code on an unlocked browser and returns the path its QR code holds. */
  async function newCodePath(): Promise<string> {
    const laptop = await unlocked();
    const res = await laptop.post("/sim/devices", {});
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("<svg");
    return page.match(/http:\/\/localhost(\/sim\/join\/[0-9A-F]{64})/)![1];
  }

  it("refuses to make a code on a browser that is not unlocked", async () => {
    const res = await new Browser().post("/sim/devices", {});
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain("/sim/join/");
  });

  it("unlocks a phone that opens the link and presses the button, for seven days", async () => {
    const path = await newCodePath();
    const phone = new Browser();

    // Looking at the page does not use the code up, however often.
    for (let look = 0; look < 2; look++) {
      const ask = await phone.get(path);
      expect(ask.status).toBe(200);
      expect(await ask.text()).toContain("Unlock this device");
      expect(phone.cookies.has("admin")).toBe(false);
    }

    const res = await phone.post(path, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/sim/roles");
    expect(res.headers.get("set-cookie")).toMatch(/admin=[0-9A-Fa-f]{64}; Max-Age=604800; Path=\/sim; HttpOnly; SameSite=Lax/);
    expect(await (await phone.get("/sim/roles")).text()).toContain("Demo controls");
    expect((await phone.post("/sim/roles/tech", {})).status).toBe(303);
  });

  it("works once", async () => {
    const path = await newCodePath();
    expect((await new Browser().post(path, {})).status).toBe(303);

    const second = new Browser();
    const res = await second.post(path, {});
    expect(res.status).toBe(410);
    expect(await res.text()).toContain("This code no longer works");
    expect(second.cookies.has("admin")).toBe(false);
    expect((await second.get(path)).status).toBe(410);
  });

  it("stops working after five minutes", async () => {
    const path = await newCodePath();
    await env.DB.prepare("UPDATE login_codes SET expires_at = ? WHERE email = 'demo-device'").bind(Date.now() - 1).run();
    const phone = new Browser();
    expect((await phone.get(path)).status).toBe(410);
    expect((await phone.post(path, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("stops working when the admin token is replaced", async () => {
    const path = await newCodePath();
    const phone = new Browser({ ...env, ADMIN_TOKEN: "a-new-token" });
    expect((await phone.post(path, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("stops an earlier code working once a new one is made, and leaves sign-in codes alone", async () => {
    const now = Date.now();
    await env.DB.prepare("INSERT INTO login_codes (id, email, code_hash, created_at, expires_at) VALUES (?, 'someone@example.com', 'abc', ?, ?)")
      .bind(crypto.randomUUID(), now, now + 600_000)
      .run();
    const first = await newCodePath();
    const second = await newCodePath();

    const phone = new Browser();
    expect((await phone.get(first)).status).toBe(410);
    expect((await phone.post(first, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
    expect((await phone.post(second, {})).status).toBe(303);
    expect(phone.cookies.has("admin")).toBe(true);

    const signInCodes = await env.DB.prepare("SELECT count(*) AS n FROM login_codes WHERE email = 'someone@example.com'").first<{ n: number }>();
    expect(signInCodes!.n).toBe(1);
  });

  it("refuses a made-up code", async () => {
    const phone = new Browser();
    expect((await phone.post(`/sim/join/${"0".repeat(64)}`, {})).status).toBe(410);
    expect(phone.cookies.has("admin")).toBe(false);
  });

  it("does not exist in production", async () => {
    const path = await newCodePath();
    const admin = `admin=${(await unlocked()).cookies.get("admin")}`;
    for (const bad of NOT_TEST) {
      expect((await app.request(`https://example.com${path}`, {}, bad)).status).toBe(404);
      const join = await app.request(`https://example.com${path}`, formPost("https://example.com"), bad);
      expect(join.status).toBe(404);
      expect(join.headers.get("set-cookie")).toBeNull();
      expect((await app.request("https://example.com/sim/devices", formPost("https://example.com", admin), bad)).status).toBe(404);
    }
  });
});
