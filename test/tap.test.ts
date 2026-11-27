import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { getTag, registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

const BASE = "http://localhost";
let serial = 0;

/** Registers a fresh blank tag. Each one also gets its own address so rate limits never mix. */
async function newTag(): Promise<{ uid: string; ip: string }> {
  serial += 1;
  const uid = "FF0000000000" + serial.toString(16).toUpperCase().padStart(2, "0");
  await registerTag(env.DB, uid, 0, "simulated");
  return { uid, ip: `10.0.0.${serial}` };
}

async function signedLink(uid: string, counter: number): Promise<string> {
  const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
  return formatTagLink(BASE, uid, counter, bytesToHex(await expectedMac(key, hexToBytes(uid), counter)));
}

const get = (url: string, ip: string, cookie?: string) =>
  app.request(url, { headers: { "cf-connecting-ip": ip, ...(cookie ? { cookie } : {}) } }, env);

const tapCookie = (res: Response) => res.headers.get("set-cookie")?.match(/tap=[^;]+/)?.[0] ?? null;

describe("GET /1/:uid (spec section 5.4)", () => {
  it("issues a pass for a valid, fresh tap on a blank tag and redirects to setup", async () => {
    const { uid, ip } = await newTag();
    const res = await get(await signedLink(uid, 1), ip);

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/setup/${uid}`);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/tap=[0-9A-F]{64}/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Max-Age=1800/i);
    expect((await getTag(env.DB, uid))?.last_counter).toBe(1);

    const page = await get(`${BASE}/setup/${uid}`, ip, tapCookie(res)!);
    expect(await page.text()).toContain("Verified tap");
  });

  it("gives no pass when the same link is used twice", async () => {
    const { uid, ip } = await newTag();
    const link = await signedLink(uid, 1);
    expect(tapCookie(await get(link, ip))).not.toBeNull();

    const replay = await get(link, ip);
    expect(replay.status).toBe(302);
    expect(replay.headers.get("location")).toBe(`/setup/${uid}`);
    expect(tapCookie(replay)).toBeNull();
  });

  it("gives no pass for a counter lower than one already accepted", async () => {
    const { uid, ip } = await newTag();
    expect(tapCookie(await get(await signedLink(uid, 7), ip))).not.toBeNull();
    expect(tapCookie(await get(await signedLink(uid, 6), ip))).toBeNull();
  });

  it("accepts a counter that skips ahead", async () => {
    const { uid, ip } = await newTag();
    expect(tapCookie(await get(await signedLink(uid, 1), ip))).not.toBeNull();
    expect(tapCookie(await get(await signedLink(uid, 40), ip))).not.toBeNull();
  });

  it("gives no pass for a wrong signature and does not move the counter", async () => {
    const { uid, ip } = await newTag();
    const res = await get(formatTagLink(BASE, uid, 3, "0000000000000000"), ip);
    expect(res.status).toBe(302);
    expect(tapCookie(res)).toBeNull();
    expect((await getTag(env.DB, uid))?.last_counter).toBe(0);
  });

  it("treats a QR link as a visit with no pass", async () => {
    const { uid, ip } = await newTag();
    const res = await get(formatTagLink(BASE, uid), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(`/setup/${uid}`);
    expect(tapCookie(res)).toBeNull();

    const page = await get(`${BASE}/setup/${uid}`, ip);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("accepts a lowercase link", async () => {
    const { uid, ip } = await newTag();
    const link = (await signedLink(uid, 1)).replace(uid, uid.toLowerCase());
    expect(tapCookie(await get(link, ip))).not.toBeNull();
  });

  it("shows the neutral card for an unknown, malformed or retired tag", async () => {
    const unknown = await get(`${BASE}/1/FF0000000000EE`, "10.0.1.1");
    expect(unknown.status).toBe(404);
    expect(await unknown.text()).toContain("This tag is not active.");

    expect((await get(`${BASE}/1/not-a-tag`, "10.0.1.2")).status).toBe(404);

    const { uid, ip } = await newTag();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(uid).run();
    expect((await get(await signedLink(uid, 1), ip)).status).toBe(404);
  });

  it("redirects an active tag to its system page", async () => {
    const { uid, ip } = await newTag();
    await env.DB.prepare("UPDATE tags SET status = 'active', thing_id = 'thing-1' WHERE uid = ?").bind(uid).run();
    const res = await get(await signedLink(uid, 1), ip);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/s/thing-1");
    expect(tapCookie(res)).not.toBeNull();
  });

  it("turns away an address that taps far more than 30 times in a minute", async () => {
    const { uid } = await newTag();
    const link = formatTagLink(BASE, uid);
    const statuses: number[] = [];
    for (let i = 0; i < 70; i++) statuses.push((await get(link, "10.9.9.9")).status);

    expect(statuses[0]).toBe(302);
    // The limiter counts in one-minute windows. Even if the run crosses a window edge,
    // at most 60 of 70 requests can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);

    const blocked = await get(link, "10.9.9.9");
    expect(await blocked.text()).toContain("Too many taps");
  });
});

describe("tap passes (spec section 5.7)", () => {
  it("does not let a pass for one tag verify another", async () => {
    const a = await newTag();
    const b = await newTag();
    const cookie = tapCookie(await get(await signedLink(a.uid, 1), a.ip))!;
    const page = await get(`${BASE}/setup/${b.uid}`, b.ip, cookie);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("stops working once it has expired", async () => {
    const { uid, ip } = await newTag();
    const cookie = tapCookie(await get(await signedLink(uid, 1), ip))!;
    await env.DB.prepare("UPDATE tap_passes SET expires_at = ? WHERE tag_uid = ?").bind(Date.now() - 1, uid).run();
    const page = await get(`${BASE}/setup/${uid}`, ip, cookie);
    expect(await page.text()).toContain("Not a verified tap");
  });

  it("stores only a hash of the cookie token", async () => {
    const { uid, ip } = await newTag();
    const token = tapCookie(await get(await signedLink(uid, 1), ip))!.slice("tap=".length);
    const row = await env.DB.prepare("SELECT token_hash FROM tap_passes WHERE tag_uid = ?")
      .bind(uid)
      .first<{ token_hash: string }>();
    expect(row?.token_hash).toMatch(/^[0-9A-F]{64}$/);
    expect(row?.token_hash).not.toBe(token);
  });
});
