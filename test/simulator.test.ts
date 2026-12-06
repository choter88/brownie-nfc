import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { getTag } from "../src/tags/registry";
import { createSimTag, simulateTap } from "../src/tags/simulator";

const BASE = "http://localhost";
const form = (fields: Record<string, string>) => ({
  method: "POST",
  body: new URLSearchParams(fields),
  headers: { origin: BASE, "content-type": "application/x-www-form-urlencoded" },
});

async function unlock(): Promise<string> {
  const res = await app.request(`${BASE}/sim/unlock`, form({ token: "test-admin-token" }), env);
  expect(res.status).toBe(303);
  return res.headers.get("set-cookie")!.match(/admin=[^;]+/)![0];
}

describe("simulated chips (spec section 5.8)", () => {
  it("creates a blank tag whose UID starts with FF", async () => {
    const uid = await createSimTag(env);
    expect(uid).toMatch(/^FF[0-9A-F]{12}$/);
    expect(await getTag(env.DB, uid)).toMatchObject({ source: "simulated", key_version: 0, status: "blank" });
  });

  it("produces links the server accepts, with a counter that rises by one per tap", async () => {
    const uid = await createSimTag(env);

    const first = await simulateTap(env, BASE, uid);
    expect(first).toMatch(new RegExp(`^${BASE}/1/${uid}\\?c=000001&m=[0-9A-F]{16}$`));
    const res = await app.request(first!, { headers: { "cf-connecting-ip": "10.1.0.1" } }, env);
    expect(res.status).toBe(302);
    expect(res.headers.get("set-cookie")).toMatch(/tap=/);

    const second = await simulateTap(env, BASE, uid);
    expect(second).toContain("c=000002");
    expect((await getTag(env.DB, uid))?.last_counter).toBe(1);
  });

  it("returns null for a UID that is not a simulated tag", async () => {
    expect(await simulateTap(env, BASE, "FF0000000000AA")).toBeNull();
  });
});

describe("the /sim pages", () => {
  it("does not exist in production", async () => {
    const res = await app.request("https://example.com/sim", {}, { ...env, ENV: "production" });
    expect(res.status).toBe(404);
  });

  it("does not exist when ENV is mistyped or missing, or for POST /sim/tags in production", async () => {
    for (const bad of [{ ...env, ENV: "prod" }, { ...env, ENV: undefined }] as unknown as (typeof env)[]) {
      expect((await app.request("https://example.com/sim", {}, bad)).status).toBe(404);
      const res = await app.request(
        "https://example.com/sim/unlock",
        { ...form({ token: "test-admin-token" }), headers: { origin: "https://example.com" } },
        bad,
      );
      expect(res.status).toBe(404);
    }
    const res = await app.request(
      "https://example.com/sim/tags",
      { ...form({}), headers: { origin: "https://example.com" } },
      { ...env, ENV: "production" },
    );
    expect(res.status).toBe(404);
  });

  it("asks for the admin token before showing anything", async () => {
    const res = await app.request(`${BASE}/sim`, {}, env);
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain("Admin token");
    expect(body).not.toContain("New blank tag");
  });

  it("rejects a wrong admin token", async () => {
    const res = await app.request(`${BASE}/sim/unlock`, form({ token: "wrong" }), env);
    expect(res.status).toBe(403);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("keeps a browser unlocked for seven days", async () => {
    const res = await app.request(`${BASE}/sim/unlock`, form({ token: "test-admin-token" }), env);
    expect(res.headers.get("set-cookie")).toMatch(/admin=[0-9A-Fa-f]{64}; Max-Age=604800; Path=\/sim; HttpOnly; SameSite=Lax/);
  });

  it("refuses to create a tag or tap without unlocking", async () => {
    expect((await app.request(`${BASE}/sim/tags`, form({}), env)).status).toBe(403);
    const uid = await createSimTag(env);
    expect((await app.request(`${BASE}/sim/tags/${uid}/tap`, form({}), env)).status).toBe(403);
  });

  it("lets an unlocked admin create a tag and tap it", async () => {
    const cookie = await unlock();
    const withCookie = (init: RequestInit) => ({ ...init, headers: { ...init.headers, cookie } });

    const created = await app.request(`${BASE}/sim/tags`, withCookie(form({})), env);
    expect(created.status).toBe(303);

    const list = await (await app.request(`${BASE}/sim`, withCookie({}), env)).text();
    expect(list).toContain("New blank tag");
    const uid = list.match(/FF[0-9A-F]{12}/)![0];

    const tapped = await app.request(`${BASE}/sim/tags/${uid}/tap`, withCookie(form({})), env);
    expect(tapped.status).toBe(303);
    const location = tapped.headers.get("location")!;
    expect(location).toMatch(new RegExp(`^/sim/tags/${uid}/link\\?c=000001&m=[0-9A-F]{16}$`));

    const page = await (await app.request(`${BASE}${location}`, withCookie({}), env)).text();
    expect(page).toContain(`${BASE}/1/${uid}?c=000001&amp;m=`);
    expect(page).toContain("<svg");
  });

  it("shows the same link again on reload or Back, without counting another tap", async () => {
    const cookie = await unlock();
    const uid = await createSimTag(env);
    const { headers, ...rest } = form({});
    const tapped = await app.request(`${BASE}/sim/tags/${uid}/tap`, { ...rest, headers: { ...headers, cookie } }, env);
    expect(tapped.status).toBe(303);
    const location = tapped.headers.get("location")!;

    const first = await (await app.request(`${BASE}${location}`, { headers: { cookie } }, env)).text();
    expect(first).toContain(`${BASE}/1/${uid}?c=000001&amp;m=`);
    const again = await (await app.request(`${BASE}${location}`, { headers: { cookie } }, env)).text();
    expect(again).toBe(first);

    const chip = await env.DB.prepare("SELECT counter FROM sim_tags WHERE uid = ?").bind(uid).first<{ counter: number }>();
    expect(chip?.counter).toBe(1);
  });

  it("asks for the admin token before showing a link page", async () => {
    const res = await app.request(`${BASE}/sim/tags/FF0000000000AC/link?c=000001&m=0011223344556677`, {}, env);
    const body = await res.text();
    expect(body).toContain("Admin token");
    expect(body).not.toContain("<svg");
  });

  it("returns 404 for a link page without a well-formed signed link", async () => {
    const cookie = await unlock();
    for (const path of ["/sim/tags/FF0000000000AC/link", "/sim/tags/FF0000000000AC/link?c=1&m=2", "/sim/tags/nope/link?c=000001&m=0011223344556677"]) {
      expect((await app.request(`${BASE}${path}`, { headers: { cookie } }, env)).status).toBe(404);
    }
  });

  it("rejects a form posted from another site", async () => {
    const res = await app.request(
      `${BASE}/sim/unlock`,
      {
        method: "POST",
        body: new URLSearchParams({ token: "test-admin-token" }),
        headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded" },
      },
      env,
    );
    expect(res.status).toBe(403);
  });
});

describe("simulator guards", () => {
  it("does not accept a forged admin cookie", async () => {
    const cookie = `admin=${"0".repeat(64)}`;
    const page = await app.request(`${BASE}/sim`, { headers: { cookie } }, env);
    expect(await page.text()).not.toContain("New blank tag");
    const { headers, ...rest } = form({});
    const res = await app.request(`${BASE}/sim/tags`, { ...rest, headers: { ...headers, cookie } }, env);
    expect(res.status).toBe(403);
  });

  it("returns 404 when tapping a UID that is not a simulated tag", async () => {
    const { headers, ...rest } = form({});
    const res = await app.request(
      `${BASE}/sim/tags/FF0000000000AB/tap`,
      { ...rest, headers: { ...headers, cookie: await unlock() } },
      env,
    );
    expect(res.status).toBe(404);
  });
});
