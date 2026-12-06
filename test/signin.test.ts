import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { sha256Hex } from "../src/bytes";
import { Browser, codeSentTo, signedInAs } from "./browser";
import { addPerson } from "./seed";

let logSpy: MockInstance;
beforeEach(() => {
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

let serial = 0;
const newEmail = () => `signin${++serial}@example.com`;

describe("sign-in pages (spec section 8.1)", () => {
  it("asks for an email address", async () => {
    const page = await (await new Browser().get("/signin")).text();
    expect(page).toContain('type="email"');
    expect(page).toContain("Send code");
  });

  it("signs in a new person with an emailed code, asks their name, then returns them", async () => {
    const browser = new Browser();
    const email = newEmail();
    const sent = await browser.post("/signin", { email: email.toUpperCase(), next: "/somewhere" });
    expect(sent.status).toBe(200);
    const page = await sent.text();
    expect(page).toContain(`Check your email for the newest 6-digit code sent to ${email}.`);
    expect(page).toContain('autocomplete="one-time-code"');

    const res = await browser.post("/signin/code", { email, code: codeSentTo(logSpy, email), next: "/somewhere" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/signin/name?next=%2Fsomewhere");
    expect(res.headers.get("set-cookie")).toMatch(/sid=[0-9A-F]{64}; Max-Age=7776000; Path=\/; HttpOnly; SameSite=Lax/);

    expect(await (await browser.get("/signin/name?next=%2Fsomewhere")).text()).toContain("What is your name?");
    const named = await browser.post("/signin/name", { name: "  Sam Rivera ", next: "/somewhere" });
    expect(named.headers.get("location")).toBe("/somewhere");
    const row = await env.DB.prepare("SELECT name FROM people WHERE email = ?").bind(email).first<{ name: string }>();
    expect(row?.name).toBe("Sam Rivera");
  });

  it("sends a person who already has a name straight back", async () => {
    const person = await addPerson();
    const browser = new Browser();
    await browser.post("/signin", { email: person.email, next: "/setup/FF0000000000AA" });
    const res = await browser.post("/signin/code", {
      email: person.email,
      code: codeSentTo(logSpy, person.email),
      next: "/setup/FF0000000000AA",
    });
    expect(res.headers.get("location")).toBe("/setup/FF0000000000AA");
  });

  it("says the same thing whether or not the address has an account", async () => {
    const known = await addPerson();
    const unknown = newEmail();
    const a = await (await new Browser().post("/signin", { email: known.email, next: "/" })).text();
    const b = await (await new Browser().post("/signin", { email: unknown, next: "/" })).text();
    expect(a.replaceAll(known.email, "X")).toBe(b.replaceAll(unknown, "X"));
  });

  it("explains a wrong code and lets the person try again", async () => {
    const browser = new Browser();
    const email = newEmail();
    await browser.post("/signin", { email, next: "/" });
    const right = codeSentTo(logSpy, email);
    const wrong = String((Number(right) + 1) % 1_000_000).padStart(6, "0");

    const res = await browser.post("/signin/code", { email, code: wrong, next: "/" });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("That code is not right.");
    expect((await browser.post("/signin/code", { email, code: right, next: "/" })).status).toBe(303);
  });

  it("asks for a new code after too many wrong tries", async () => {
    const browser = new Browser();
    const email = newEmail();
    await browser.post("/signin", { email, next: "/" });
    let res: Response | undefined;
    for (let i = 0; i < 5; i++) res = await browser.post("/signin/code", { email, code: "abcdef", next: "/" });
    expect(await res!.text()).toContain("Ask for a new one.");
  });

  it("never sends anyone to another site after sign-in", async () => {
    for (const next of ["//evil.example", "https://evil.example", "/\\evil.example", "evil", "/\t/evil.example", "/\n/evil.example"]) {
      const browser = new Browser();
      const email = newEmail();
      await browser.post("/signin", { email, next });
      await browser.post("/signin/code", { email, code: codeSentTo(logSpy, email), next });
      const res = await browser.post("/signin/name", { name: "Pat", next });
      expect(res.headers.get("location")).toBe("/");
    }
  });

  it("sends no fourth code within 15 minutes, but still takes the newest one", async () => {
    const email = newEmail();
    // A stranger asks for three codes for someone else's address.
    for (let i = 0; i < 3; i++) expect((await new Browser().post("/signin", { email, next: "/" })).status).toBe(200);
    const newest = codeSentTo(logSpy, email);

    // The owner of the address asks next. No fourth email goes out, but the code form is shown,
    // so the newest code in their inbox still signs them in.
    const owner = new Browser();
    const res = await owner.post("/signin", { email, next: "/" });
    expect(res.status).toBe(429);
    const page = await res.text();
    expect(page).toContain("Three codes were sent to this address in the last 15 minutes.");
    expect(page).toContain('autocomplete="one-time-code"');
    expect(page).toContain(`Check your email for the newest 6-digit code sent to ${email}.`);
    const sent = logSpy.mock.calls.filter(([line]) => String(line).includes(`"to":"${email}"`));
    expect(sent).toHaveLength(3);
    expect((await owner.post("/signin/code", { email, code: newest, next: "/" })).status).toBe(303);
  });

  it("ends the person's older sessions when they sign in again", async () => {
    const person = await addPerson();
    const lostPhone = await signedInAs(person.id);
    const newPhone = new Browser();
    await newPhone.post("/signin", { email: person.email, next: "/" });
    await newPhone.post("/signin/code", { email: person.email, code: codeSentTo(logSpy, person.email), next: "/" });
    expect(await (await newPhone.get("/signin")).text()).toContain(`Signed in as ${person.email}.`);
    expect(await (await lostPhone.get("/signin")).text()).toContain("Send code");
  });

  it("ends the session a browser held before when someone else signs in on it", async () => {
    const first = await addPerson();
    const second = await addPerson();
    const browser = await signedInAs(first.id);
    const firstToken = browser.cookies.get("sid")!;
    await browser.post("/signin", { email: second.email, next: "/" });
    await browser.post("/signin/code", { email: second.email, code: codeSentTo(logSpy, second.email), next: "/" });
    const row = await env.DB.prepare("SELECT count(*) AS n FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(firstToken))
      .first<{ n: number }>();
    expect(row?.n).toBe(0);
  });

  it("turns away a connection that asks for far more than 5 codes a minute", async () => {
    const browser = new Browser();
    const statuses: number[] = [];
    for (let i = 0; i < 20; i++) statuses.push((await browser.post("/signin", { email: newEmail(), next: "/" })).status);
    expect(statuses[0]).toBe(200);
    // Even if the run crosses a one-minute window, at most 10 of 20 can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);
  });

  it("says so when the email cannot be sent, and never shows the code", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const browser = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: "re_test" }, "https://localhost");
    const email = newEmail();
    const res = await browser.post("/signin", { email, next: "/" });
    expect(res.status).toBe(502);
    const page = await res.text();
    expect(page).toContain("could not be sent");
    expect(page).not.toMatch(/\b\d{6}\b/);
    const row = await env.DB.prepare("SELECT count(*) AS n FROM login_codes WHERE email = ?").bind(email).first<{ n: number }>();
    expect(row?.n).toBe(0);
  });

  it("shows who is signed in, and signs out", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    expect(await (await browser.get("/signin")).text()).toContain(`Signed in as ${person.email}.`);
    const out = await browser.post("/signout", {});
    expect(out.headers.get("location")).toBe("/");
    expect(browser.cookies.has("sid")).toBe(false);
    expect(await (await browser.get("/signin")).text()).toContain("Send code");
  });

  it("returns to sign-in for the same page when signing out from a page, and ignores an outside address", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const page = await (await browser.get("/signin?next=%2Fhome")).text();
    expect(page).toContain('name="next" value="/home"');
    const out = await browser.post("/signout", { next: "/home" });
    expect(out.headers.get("location")).toBe("/signin?next=%2Fhome");

    const again = await signedInAs(person.id);
    const outside = await again.post("/signout", { next: "//evil.example" });
    expect(outside.headers.get("location")).toBe("/");
  });

  it("asks a signed-out visitor to sign in before naming themselves", async () => {
    const res = await new Browser().get("/signin/name?next=%2Fx");
    expect(res.headers.get("location")).toBe("/signin?next=%2Fx");
  });
});
