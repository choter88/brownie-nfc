import { env } from "cloudflare:workers";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "../src/env";
import { checkLoginCode, createLoginCode, normalizeEmail } from "../src/signin/codes";
import { createSession, endSession, findOrCreatePerson, signedIn } from "../src/signin/session";
import { addPerson, addProvider } from "./seed";

let serial = 0;
const newEmail = () => `codes${++serial}@example.com`;
const wrongCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, "0");

describe("normalizeEmail", () => {
  it("trims and lowercases an address", () => {
    expect(normalizeEmail("  Tech@Example.COM ")).toBe("tech@example.com");
  });

  it("rejects text that is not an address", () => {
    for (const bad of ["", "tech", "tech@", "@example.com", "tech@example", "a b@example.com"]) {
      expect(normalizeEmail(bad)).toBeNull();
    }
  });
});

describe("sign-in codes (spec sections 8.1 and 13)", () => {
  it("makes a 6-digit code and stores only its hash", async () => {
    const email = newEmail();
    const made = await createLoginCode(env.DB, email);
    expect(made?.code).toMatch(/^\d{6}$/);
    const row = await env.DB.prepare("SELECT code_hash FROM login_codes WHERE id = ?").bind(made!.id).first<{ code_hash: string }>();
    expect(row?.code_hash).toMatch(/^[0-9A-F]{64}$/);
    expect(row?.code_hash).not.toContain(made!.code);
  });

  it("accepts the right code once, and refuses it when reused", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, code)).toBe("ok");
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("accepts the code with spaces around it", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, ` ${code.slice(0, 3)} ${code.slice(3)} `)).toBe("ok");
  });

  it("refuses a wrong code", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, "abc")).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, code)).toBe("ok");
  });

  it("kills a code after 5 wrong tries, even if the right one comes next", async () => {
    const email = newEmail();
    const { code } = (await createLoginCode(env.DB, email))!;
    for (let i = 0; i < 4; i++) expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, wrongCode(code))).toBe("dead");
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("refuses an expired code", async () => {
    const email = newEmail();
    const { id, code } = (await createLoginCode(env.DB, email))!;
    await env.DB.prepare("UPDATE login_codes SET expires_at = ? WHERE id = ?").bind(Date.now() - 1, id).run();
    expect(await checkLoginCode(env.DB, email, code)).toBe("dead");
  });

  it("accepts only the newest code for an address", async () => {
    const email = newEmail();
    const first = (await createLoginCode(env.DB, email))!;
    const second = (await createLoginCode(env.DB, email))!;
    if (first.code !== second.code) expect(await checkLoginCode(env.DB, email, first.code)).toBe("wrong");
    expect(await checkLoginCode(env.DB, email, second.code)).toBe("ok");
  });

  it("says dead when no code was ever sent", async () => {
    expect(await checkLoginCode(env.DB, newEmail(), "123456")).toBe("dead");
  });

  it("makes at most 3 codes per address in 15 minutes", async () => {
    const email = newEmail();
    for (let i = 0; i < 3; i++) expect(await createLoginCode(env.DB, email)).not.toBeNull();
    expect(await createLoginCode(env.DB, email)).toBeNull();
    expect(await createLoginCode(env.DB, newEmail())).not.toBeNull();

    await env.DB.prepare("UPDATE login_codes SET created_at = created_at - ? WHERE email = ?").bind(16 * 60_000, email).run();
    expect(await createLoginCode(env.DB, email)).not.toBeNull();
  });
});

describe("people and sessions", () => {
  // A one-route app that reports who is signed in, using the same check every page uses.
  const probe = new Hono<AppEnv>()
    .get("/who", async (c) => c.json(await signedIn(c)))
    .get("/out", async (c) => {
      await endSession(c);
      return c.text("out");
    });
  const who = (token: string) => probe.request("/who", { headers: { cookie: `sid=${token}` } }, env);

  it("creates a person on first sign-in and finds the same one after", async () => {
    const email = newEmail();
    const first = await findOrCreatePerson(env.DB, email);
    expect(first.name).toBeNull();
    expect((await findOrCreatePerson(env.DB, email)).id).toBe(first.id);
  });

  it("knows who a session belongs to and which provider they work for", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const res = await who(await createSession(env.DB, tech.id));
    expect(await res.json()).toEqual({ personId: tech.id, email: tech.email, name: "Test person", providerId });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("stores only a hash of the session token", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    const row = await env.DB.prepare("SELECT token_hash FROM sessions WHERE person_id = ?").bind(person.id).first<{ token_hash: string }>();
    expect(row?.token_hash).not.toBe(token);
  });

  it("renews a session used after more than a day, for another 90 days", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    await env.DB.prepare("UPDATE sessions SET last_seen_at = last_seen_at - ? WHERE person_id = ?").bind(2 * 86_400_000, person.id).run();

    const res = await who(token);
    expect(res.headers.get("set-cookie")).toMatch(/sid=[0-9A-F]{64}; Max-Age=7776000; Path=\/; HttpOnly; SameSite=Lax/);
    const row = await env.DB.prepare("SELECT expires_at FROM sessions WHERE person_id = ?").bind(person.id).first<{ expires_at: number }>();
    expect(row!.expires_at).toBeGreaterThan(Date.now() + 89 * 86_400_000);
  });

  it("treats an expired or unknown session as signed out", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    await env.DB.prepare("UPDATE sessions SET expires_at = ? WHERE person_id = ?").bind(Date.now() - 1, person.id).run();
    expect(await (await who(token)).json()).toBeNull();
    expect(await (await who("0".repeat(64))).json()).toBeNull();
  });

  it("ends a session", async () => {
    const person = await addPerson();
    const token = await createSession(env.DB, person.id);
    const res = await probe.request("/out", { headers: { cookie: `sid=${token}` } }, env);
    expect(res.headers.get("set-cookie")).toMatch(/sid=;/);
    expect(await (await who(token)).json()).toBeNull();
  });
});
