// Spec sections 8.2 step 8 and 8.4, and section 13 "Invites": the handoff after setup, the invite
// email, and claiming a home.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "../src/bytes";
import { createInvite, giftWording, tagsOnYour } from "../src/records/invites";
import { createSession } from "../src/signin/session";
import { getTag } from "../src/tags/registry";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addProvider, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const DAY = 86_400_000;

afterEach(() => vi.restoreAllMocks());

/** A provider, one of its techs, and that tech's signed-in phone. */
async function techPhone() {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  return { providerId, tech, browser: await signedInAs(tech.id) };
}

/** Taps a new blank tag and confirms setup through the real route. A new home unless the fields say otherwise. */
async function setUp(browser: Browser, fields: Record<string, string> = {}) {
  const uid = await addBlankTag();
  await browser.get((await simulateTap(env, BASE, uid))!);
  const photo = await browser.send("/photos", { method: "POST", body: JPEG, headers: { "content-type": "image/jpeg", origin: BASE } });
  const res = await browser.post(`/setup/${uid}`, {
    kind_id: FURNACE_V2,
    field_model: "59SC5",
    unit_photo_id: (await photo.json<{ id: string }>()).id,
    label_photo_id: "",
    place: "new",
    new_place_label: "12 Oak Street",
    ...fields,
  });
  return { uid, res, location: res.headers.get("location") ?? "", thingId: (await getTag(env.DB, uid))?.thing_id ?? null };
}

const tokenIn = (text: string) => text.match(/[0-9A-F]{64}/)![0];

const placeOf = async (thingId: string | null) =>
  (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>())!.place_id;

const invitesAt = async (placeId: string) =>
  (await env.DB.prepare("SELECT * FROM invites WHERE place_id = ?").bind(placeId).all<Record<string, unknown>>()).results;

const ownerOf = async (placeId: string) =>
  (await env.DB.prepare("SELECT owner_person_id, claimed_at FROM places WHERE id = ?").bind(placeId).first<{ owner_person_id: string | null; claimed_at: number | null }>())!;

/** A home with one furnace, set up by Test Heating, and a fresh invite for it. */
async function invitedHome() {
  const home = await addProviderWithThing();
  return { ...home, token: await createInvite(env.DB, home.placeId, home.techId) };
}

describe("the handoff after setup (spec section 8.2, step 8)", () => {
  it("sends a new home to its handoff page, with the code, the gift wording and Skip", async () => {
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser);
    expect(location).toMatch(/^\/handoff\/[0-9A-F]{64}$/);

    const page = await (await browser.get(location)).text();
    expect(page).toContain("Hand it to the homeowner");
    expect(page).toContain("12 Oak Street: Furnace");
    expect(page).toContain("<svg");
    expect(page).toContain("We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it");
    expect(page).toContain("Email it instead");
    expect(page).toContain(`<a class="button" href="/s/${thingId}">Skip</a>`);
    expect(page).not.toContain("Invite emailed");

    // Only a hash of the link's token is stored, and the link lasts 14 days.
    const [invite] = await invitesAt(await placeOf(thingId));
    expect(invite.token_hash).toBe(await sha256Hex(tokenIn(location)));
    expect(invite.sent_to_email).toBeNull();
    expect(Number(invite.expires_at) - Number(invite.created_at)).toBe(14 * DAY);
  });

  it("emails the invite when the tech gives the homeowner's email", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser, providerId } = await techPhone();
    const { location } = await setUp(browser, { owner_email: " Pat@Example.com " });
    const token = tokenIn(location);

    const [email] = emailsTo(logSpy, "pat@example.com");
    expect(email.subject).toBe("Demo Heating & Air put a smart tag on your furnace");
    expect(email.text).toContain("We put a smart tag on your furnace.");
    expect(email.text).toContain(`${BASE}/claim/${token}`);
    expect(email.html).toContain("<strong>Demo Heating &amp; Air</strong>");
    expect(email.html).toContain(`href="${BASE}/claim/${token}"`);
    const office = await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>();
    expect(email.replyTo).toBe(office!.contact_email);

    const page = await (await browser.get(location)).text();
    expect(page).toContain("Invite emailed to pat@example.com.");
    expect(page).toContain("Email it again");
    expect(page).toContain(">Done</a>");
  });

  it("refuses a homeowner's email that is not an address, before anything is saved", async () => {
    const { browser } = await techPhone();
    const { res, uid } = await setUp(browser, { owner_email: "pat@" });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("email should be a full address, like name@example.com.");
    expect(page).toContain('name="owner_email" value="pat@"');
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("goes straight to the system when the home already exists, and makes no new invite", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const first = await setUp(browser);
    const placeId = await placeOf(first.thingId);

    const second = await setUp(browser, { place: placeId, owner_email: "pat@example.com" });
    expect(second.location).toBe(`/s/${second.thingId}`);
    expect(await placeOf(second.thingId)).toBe(placeId);
    expect(await invitesAt(placeId)).toHaveLength(1);
    expect(emailsTo(logSpy, "pat@example.com")).toHaveLength(0);
  });

  it("shows the handoff page only to the provider that looks after the home", async () => {
    const { browser } = await techPhone();
    const { location } = await setUp(browser);
    const other = await techPhone();
    for (const visitor of [new Browser(), other.browser]) {
      const res = await visitor.get(location);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain("This link does not work.");
    }
  });

  it("emails the same link from the handoff page, and says where it went", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser);

    const bad = await browser.post(`${location}/email`, { email: "pat" });
    expect(bad.status).toBe(400);
    expect(await bad.text()).toContain("Enter a full email address, like name@example.com.");

    const sent = await browser.post(`${location}/email`, { email: "pat@example.com" });
    expect(sent.status).toBe(303);
    expect(sent.headers.get("location")).toBe(location);
    expect(emailsTo(logSpy, "pat@example.com")[0].text).toContain(`${BASE}/claim/${tokenIn(location)}`);
    const invites = await invitesAt(await placeOf(thingId));
    expect(invites).toHaveLength(1);
    expect(invites[0].sent_to_email).toBe("pat@example.com");
  });

  it("gives a different address a new link, and the first address's link stops working", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser, { owner_email: "pat@gmial.com" });
    const placeId = await placeOf(thingId);
    const oldToken = tokenIn(location);

    const res = await browser.post(`${location}/email`, { email: "pat@gmail.com" });
    expect(res.status).toBe(303);
    const moved = res.headers.get("location")!;
    expect(moved).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    expect(moved).not.toBe(location);
    const [email] = emailsTo(logSpy, "pat@gmail.com");
    expect(email.text).toContain(`${BASE}/claim/${tokenIn(moved)}`);
    expect(email.text).not.toContain(oldToken);
    const invites = await invitesAt(placeId);
    expect(invites).toHaveLength(1);
    expect(invites[0].sent_to_email).toBe("pat@gmail.com");

    // Whoever got the mistyped email cannot claim the home.
    const old = await new Browser().get(`/claim/${oldToken}`);
    expect(old.status).toBe(404);
    expect(await old.text()).toContain("This link does not work.");
    await (await signedInAs((await addPerson()).id)).post(`/claim/${oldToken}`, {});
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();

    // The tech pressing Back lands on the old handoff page, which says what to do.
    const back = await browser.get(location);
    expect(back.status).toBe(404);
    expect(await back.text()).toContain("If you sent this invite yourself, send a new one from your provider page.");
  });

  it("emails the same link again to the same address", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const { browser } = await techPhone();
    const { location, thingId } = await setUp(browser, { owner_email: "pat@example.com" });

    const res = await browser.post(`${location}/email`, { email: "Pat@Example.com" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(location);
    expect(await invitesAt(await placeOf(thingId))).toHaveLength(1);
    const emails = emailsTo(logSpy, "pat@example.com");
    expect(emails).toHaveLength(2);
    expect(emails[1].text).toContain(`${BASE}/claim/${tokenIn(location)}`);
  });

  it("says so when the invite email cannot be sent, and still shows the code", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { browser, tech } = await techPhone();
    const { location, thingId } = await setUp(browser);

    // The demo sends real email, and here it has no key to send with.
    const demo = new Browser({ ...env, ENV: "demo", RESEND_API_KEY: undefined }, "https://localhost");
    demo.cookies.set("sid", await createSession(env.DB, tech.id));
    const res = await demo.post(`${location}/email`, { email: "pat@example.com" });
    expect(res.headers.get("location")).toBe(`${location}?unsent=1`);

    const page = await (await demo.get(`${location}?unsent=1`)).text();
    expect(page).toContain("The invite email could not be sent.");
    expect(page).toContain("<svg");
    expect((await invitesAt(await placeOf(thingId)))[0].sent_to_email).toBeNull();
  });
});

describe("inviting from a home (spec section 8.4, invite rules)", () => {
  it("lets a member of the provider that set the home up make an invite, with the logo in its email", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const home = await addProviderWithThing();
    await env.DB.prepare("UPDATE providers SET logo = 'air-concepts.png' WHERE id = ?").bind(home.providerId).run();
    const tech = await signedInAs(home.techId);

    const res = await tech.post(`/places/${home.placeId}/invite`, { email: "pat@example.com" });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    expect(emailsTo(logSpy, "pat@example.com")[0].html).toContain(`<img src="${BASE}/brand/air-concepts.png" alt="Test Heating" height="56"/>`);

    // Without an address it only makes the code.
    const plain = await tech.post(`/places/${home.placeId}/invite`, {});
    expect(plain.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    expect(emailsTo(logSpy, "pat@example.com")).toHaveLength(1);
  });

  it("refuses anyone else, a home that has an owner, and an address that is not one", async () => {
    const home = await addProviderWithThing();
    const other = await addProviderWithThing();
    const tech = await signedInAs(home.techId);

    expect((await new Browser().post(`/places/${home.placeId}/invite`, {})).status).toBe(403);
    expect((await (await signedInAs(other.techId)).post(`/places/${home.placeId}/invite`, {})).status).toBe(403);
    expect((await tech.post("/places/no-such-home/invite", {})).status).toBe(403);
    expect((await tech.post(`/places/${home.placeId}/invite`, { email: "pat" })).status).toBe(400);
    expect(await invitesAt(home.placeId)).toHaveLength(0);

    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, home.placeId).run();
    const owned = await tech.post(`/places/${home.placeId}/invite`, {});
    expect(owned.status).toBe(409);
    expect(await owned.text()).toContain("This home already has an owner.");
  });
});

describe("claiming a home (spec section 8.4)", () => {
  it("shows only the kinds of system at the home and the provider's name", async () => {
    const { token } = await invitedHome();
    const res = await new Browser().get(`/claim/${token}`);
    expect(res.status).toBe(200);
    const page = await res.text();
    expect(page).toContain("Is this your home?");
    expect(page).toContain("Test Heating put a smart tag on your furnace.");
    expect(page).toContain("This is my home");
    expect(page).not.toContain("12 Oak Street");
    expect(page).not.toContain("Carrier");
    expect(page).not.toContain("SN-12345");
  });

  it("asks someone who is not signed in to sign in, and changes nothing until they press again", async () => {
    const { token, placeId } = await invitedHome();
    const res = await new Browser().post(`/claim/${token}`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/signin?next=%2Fclaim%2F${token}`);
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("makes the signed-in person the owner, marks the invite used and opens their systems", async () => {
    const { token, placeId, thingId } = await invitedHome();
    const person = await addPerson();
    const browser = await signedInAs(person.id);

    const res = await browser.post(`/claim/${token}`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/home");

    const place = await ownerOf(placeId);
    expect(place.owner_person_id).toBe(person.id);
    expect(place.claimed_at).toBeGreaterThan(0);
    expect((await invitesAt(placeId))[0]).toMatchObject({ claimed_by_person_id: person.id, claimed_at: place.claimed_at });
    expect(await (await browser.get("/home")).text()).toContain(`href="/s/${thingId}"`);
    // The owner now sees the whole record.
    expect(await (await browser.get(`/s/${thingId}`)).text()).toContain("SN-12345");
  });

  it("says a used link has already been used, and sends its owner to their systems", async () => {
    const { token, placeId } = await invitedHome();
    const owner = await addPerson();
    const ownerBrowser = await signedInAs(owner.id);
    await ownerBrowser.post(`/claim/${token}`, {});

    const stranger = await new Browser().get(`/claim/${token}`);
    expect(stranger.status).toBe(410);
    expect(await stranger.text()).toContain("This link has already been used.");

    const second = await (await signedInAs((await addPerson()).id)).post(`/claim/${token}`, {});
    expect(second.status).toBe(410);
    expect((await ownerOf(placeId)).owner_person_id).toBe(owner.id);

    expect((await ownerBrowser.get(`/claim/${token}`)).headers.get("location")).toBe("/home");
  });

  it("says an expired link has expired, and does not accept it", async () => {
    const { token, placeId } = await invitedHome();
    await env.DB.prepare("UPDATE invites SET expires_at = ? WHERE place_id = ?").bind(Date.now() - 1, placeId).run();

    const res = await new Browser().get(`/claim/${token}`);
    expect(res.status).toBe(410);
    const page = await res.text();
    expect(page).toContain("This link has expired.");
    expect(page).toContain("Ask Test Heating to send you a new one.");

    await (await signedInAs((await addPerson()).id)).post(`/claim/${token}`, {});
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("cancels the earlier link when a newer invite is made", async () => {
    const { token, placeId, techId } = await invitedHome();
    const newer = await createInvite(env.DB, placeId, techId);

    const old = await new Browser().get(`/claim/${token}`);
    expect(old.status).toBe(404);
    expect(await old.text()).toContain("This link does not work.");
    expect((await new Browser().get(`/claim/${newer}`)).status).toBe(200);
    expect(await invitesAt(placeId)).toHaveLength(1);
  });

  it("does not let a member of the provider that set the home up claim it", async () => {
    const { token, placeId, techId } = await invitedHome();
    const tech = await signedInAs(techId);
    expect(await (await tech.get(`/claim/${token}`)).text()).not.toContain("This is my home");

    const res = await tech.post(`/claim/${token}`, {});
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("a provider cannot own a home it looks after");
    expect((await ownerOf(placeId)).owner_person_id).toBeNull();
  });

  it("treats a link that is not a token like one that does not exist", async () => {
    const res = await new Browser().get("/claim/not-a-token");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("This link does not work.");
  });
});

describe("the gift wording (spec section 8.2, step 8)", () => {
  it("names the kind, and reads right for several systems and for the kind called Other", () => {
    expect(tagsOnYour(["Furnace"])).toBe("a smart tag on your furnace");
    expect(tagsOnYour(["Furnace", "Air conditioner"])).toBe("smart tags on your furnace and air conditioner");
    expect(tagsOnYour(["Other"])).toBe("a smart tag on your equipment");
    expect(giftWording(["Furnace"])).toBe(
      "We put a smart tag on your furnace. Tap it any time to see its history, warranty and when it's due. It's yours, free, even if you ever switch companies.",
    );
    expect(giftWording(["Furnace", "Air conditioner"])).toContain("Tap one any time");
    expect(giftWording(["Furnace", "Air conditioner"])).toContain("They're yours, free");
  });
});
