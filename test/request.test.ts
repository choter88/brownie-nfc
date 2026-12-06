// Spec section 8.5, and section 13 "Service request email": the owner asks the provider for service.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { createSession } from "../src/signin/session";
import { BASE, Browser, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

afterEach(() => vi.restoreAllMocks());

/** Pat Lee's furnace, made in 2019, looked after by Test Heating, with one visit 40 days ago. */
async function ownedFurnace() {
  const providerId = await addProvider();
  await env.DB.prepare("UPDATE providers SET phone = '(714) 555-0100' WHERE id = ?").bind(providerId).run();
  const office = (await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>())!.contact_email;
  const tech = await addPerson({ id: providerId, role: "tech" });
  const owner = await addPerson(undefined, "Pat Lee");
  const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, kindId: FURNACE_V2, createdAt: Date.now() - 400 * DAY });
  const visitedAt = Date.now() - 40 * DAY;
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Annual service. Replaced the filter."}', 1, ?)`,
  )
    .bind(crypto.randomUUID(), thing.thingId, tech.id, providerId, visitedAt)
    .run();
  return { providerId, office, techId: tech.id, owner, visitedAt, browser: await signedInAs(owner.id), ...thing };
}

const requests = async (thingId: string) =>
  (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'service_request' ORDER BY rowid").bind(thingId).all<Record<string, unknown>>())
    .results;

/** Opens the form and returns the fields to send it with. */
async function form(browser: Browser, thingId: string, fields: Record<string, string> = {}): Promise<Record<string, string>> {
  const page = await (await browser.get(`/s/${thingId}/request`)).text();
  return { request_id: page.match(/name="request_id" value="([^"]+)"/)![1], message: "", phone: "", ...fields };
}

describe("the Request service button (spec sections 8.4 and 8.5)", () => {
  it("is offered to the owner, on the system page and on their card, and to nobody else", async () => {
    const home = await ownedFurnace();
    const link = `href="/s/${home.thingId}/request"`;
    expect(await (await home.browser.get(`/s/${home.thingId}`)).text()).toContain(link);
    expect(await (await home.browser.get("/home")).text()).toContain(link);
    expect(await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text()).not.toContain(link);
    expect(await (await new Browser().get(`/s/${home.thingId}`)).text()).not.toContain(link);
  });
});

describe("the request form", () => {
  it("shows the owner the form and says what is shared", async () => {
    const home = await ownedFurnace();
    const res = await home.browser.get(`/s/${home.thingId}/request`);
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("<h1>Request service</h1>");
    expect(page).toContain("Furnace, 12 Oak Street");
    expect(page).toContain(`Test Heating gets your name (Pat Lee), your email address (${home.owner.email}) and this system`);
    expect(page).toContain("Send request");
  });

  it("sends someone not signed in to sign in, and refuses anyone who is not the owner", async () => {
    const home = await ownedFurnace();
    const anonymous = await new Browser().get(`/s/${home.thingId}/request`);
    expect(anonymous.status).toBe(302);
    expect(anonymous.headers.get("location")).toBe(`/signin?next=%2Fs%2F${home.thingId}%2Frequest`);

    const tech = await signedInAs(home.techId);
    const page = await tech.get(`/s/${home.thingId}/request`);
    expect(page.status).toBe(403);
    expect(await page.text()).toContain("You cannot request service here.");
    const sent = await tech.post(`/s/${home.thingId}/request`, { request_id: crypto.randomUUID(), message: "Hello", phone: "" });
    expect(sent.status).toBe(403);
    expect(await requests(home.thingId)).toHaveLength(0);

    expect((await home.browser.get("/s/no-such-system/request")).status).toBe(404);
  });
});

describe("sending a request (spec section 8.5)", () => {
  it("emails the provider what it needs, with the owner as the reply-to address, and records the request", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    const fields = await form(home.browser, home.thingId, { message: "No heat since this morning.", phone: "714 555 0199" });
    const res = await home.browser.post(`/s/${home.thingId}/request`, fields);
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${home.thingId}`);

    const [email] = emailsTo(logSpy, home.office);
    expect(email.subject).toBe("Service request: Furnace, 12 Oak Street");
    expect(email.replyTo).toBe(home.owner.email);
    expect(email.html).toBeUndefined();
    const age = new Date().getUTCFullYear() - 2019;
    for (const line of [
      "Pat Lee asked for service on this system.",
      "Message: No heat since this morning.",
      `Email: ${home.owner.email}`,
      "Phone: 714 555 0199",
      "System: Furnace",
      "Model: 59SC5",
      "Serial number: SN-12345",
      `Year made: 2019 (about ${age} years old)`,
      "Home: 12 Oak Street",
      `Last visit: ${formatDate(home.visitedAt, "UTC", false)}. Annual service. Replaced the filter.`,
      `Next tune-up due: ${formatMonth(addMonths(home.visitedAt, 12), "UTC")}`,
      `${BASE}/s/${home.thingId}`,
    ]) {
      expect(email.text).toContain(line);
    }

    const [log] = await requests(home.thingId);
    expect(log).toMatchObject({ id: fields.request_id, author_person_id: home.owner.id, author_provider_id: null, verified_on_site: 0 });
    expect(JSON.parse(log.card as string)).toEqual({
      message: "No heat since this morning.",
      name: "Pat Lee",
      email: home.owner.email,
      phone: "714 555 0199",
      to_provider_id: home.providerId,
      to_provider_name: "Test Heating",
    });

    // The owner sees that it went, on the system page and on their card.
    const sentLine = `Service request sent to Test Heating on ${formatDate(Date.now(), "UTC", false)}.`;
    const page = await (await home.browser.get(`/s/${home.thingId}`)).text();
    expect(page).toContain(sentLine);
    expect(page).toContain("Service request</strong>");
    expect(page).toContain("No heat since this morning.");
    expect(await (await home.browser.get("/home")).text()).toContain(sentLine);
  });

  it("shows a request to the provider it went to, with the contact details shared, and to no other provider", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId, { message: "No heat since this morning." }));
    // A request that went to some other provider, as the next spec will allow.
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'service_request', ?, '{"message":"For someone else.","to_provider_id":"another-provider"}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), home.thingId, home.owner.id, Date.now())
      .run();

    const page = await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text();
    expect(page).toContain("Service request</strong>");
    expect(page).toContain("No heat since this morning.");
    expect(page).toContain(`From Pat Lee, ${home.owner.email}`);
    expect(page).not.toContain("For someone else.");
  });

  it("records one request and sends one email when Send is pressed twice", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    const fields = await form(home.browser, home.thingId, { message: "Pressed twice." });
    await home.browser.post(`/s/${home.thingId}/request`, fields);
    const second = await home.browser.post(`/s/${home.thingId}/request`, fields);
    expect(second.status).toBe(303);
    expect(await requests(home.thingId)).toHaveLength(1);
    expect(emailsTo(logSpy, home.office)).toHaveLength(1);
  });

  it("refuses a request number that already belongs to another entry, and sends nothing", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    const other = await ownedFurnace();
    expect((await other.browser.post(`/s/${other.thingId}/request`, await form(other.browser, other.thingId))).status).toBe(303);
    const [otherRequest] = await requests(other.thingId);
    // This system's own visit is an entry too, of another kind.
    const visit = (await env.DB.prepare("SELECT id FROM logs WHERE thing_id = ? AND type = 'visit'").bind(home.thingId).first<{ id: string }>())!;

    for (const id of [otherRequest.id as string, visit.id]) {
      const res = await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId, { request_id: id }));
      expect(res.status).toBe(400);
      expect(await res.text()).toContain("That form was not complete. Send it again.");
    }
    expect(emailsTo(logSpy, home.office)).toHaveLength(0);
    expect(await requests(home.thingId)).toHaveLength(0);
  });

  it("accepts at most 3 requests for a system in a day (spec section 11)", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await ownedFurnace();
    for (let i = 0; i < 3; i++) {
      expect((await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId))).status).toBe(303);
    }
    const fourth = await home.browser.post(`/s/${home.thingId}/request`, await form(home.browser, home.thingId));
    expect(fourth.status).toBe(429);
    const page = await fourth.text();
    expect(page).toContain("This system has had 3 requests in the last day.");
    expect(page).toContain('href="tel:7145550100"');
    expect(await requests(home.thingId)).toHaveLength(3);
    expect(emailsTo(logSpy, home.office)).toHaveLength(3);
  });

  it("records nothing when the email cannot be sent, says so, and keeps what was typed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const home = await ownedFurnace();
    // The demo sends real email, and here it has no key to send with.
    const demo = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: undefined }, "https://localhost");
    demo.cookies.set("sid", await createSession(env.DB, home.owner.id));
    const fields = await form(demo, home.thingId, { message: "Still no heat." });

    const res = await demo.post(`/s/${home.thingId}/request`, fields);
    expect(res.status).toBe(502);
    const page = await res.text();
    expect(page).toContain("The request could not be sent.");
    expect(page).toContain("Still no heat.");
    // The next try is a new request, so the email service does not mistake it for a repeat.
    expect(page.match(/name="request_id" value="([^"]+)"/)![1]).not.toBe(fields.request_id);
    expect(await requests(home.thingId)).toHaveLength(0);
  });

  it("refuses a message that is too long, a phone number that is not one, and a form without its id", async () => {
    const home = await ownedFurnace();
    const send = async (fields: Record<string, string>) =>
      home.browser.post(`/s/${home.thingId}/request`, { ...(await form(home.browser, home.thingId)), ...fields });

    const long = await send({ message: "x".repeat(1001) });
    expect(long.status).toBe(400);
    expect(await long.text()).toContain("The message can be up to 1,000 letters.");
    const phone = await send({ phone: "call me" });
    expect(phone.status).toBe(400);
    expect(await phone.text()).toContain("The phone number should be digits");
    expect((await send({ request_id: "not-an-id" })).status).toBe(400);
    expect(await requests(home.thingId)).toHaveLength(0);
  });
});
