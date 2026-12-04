// Spec section 8.4, steps 4 and 5: what the owner of a home sees.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser, signedInAs } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

/** A provider with a phone number, its tech, and a home with one furnace that the owner has claimed. */
async function ownedHome(owner?: { id: string; email: string }) {
  const providerId = await addProvider();
  await env.DB.prepare("UPDATE providers SET phone = '(714) 555-0100' WHERE id = ?").bind(providerId).run();
  const tech = await addPerson({ id: providerId, role: "tech" });
  owner ??= await addPerson();
  const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, kindId: FURNACE_V2, createdAt: Date.now() - 200 * DAY });
  return { providerId, techId: tech.id, owner, ...thing };
}

async function addVisit(home: { thingId: string; techId: string; providerId: string }, at: number): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Annual service"}', 1, ?)`,
  )
    .bind(crypto.randomUUID(), home.thingId, home.techId, home.providerId, at)
    .run();
}

describe("the homeowner's page (spec section 8.4, step 4)", () => {
  it("sends a visitor who is not signed in to sign in", async () => {
    const res = await new Browser().get("/home");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/signin?next=%2Fhome");
  });

  it("shows one card per system in the owner's homes: model, last visit, next due and provider", async () => {
    const first = await ownedHome();
    const second = await ownedHome(first.owner);
    const someoneElses = await ownedHome();
    const visitedAt = Date.now() - 30 * DAY;
    await addVisit(first, visitedAt);

    const page = await (await (await signedInAs(first.owner.id)).get("/home")).text();
    expect(page).toContain(`href="/s/${first.thingId}"`);
    expect(page).toContain(`href="/s/${second.thingId}"`);
    expect(page).not.toContain(someoneElses.thingId);
    expect(page).toContain("12 Oak Street");
    expect(page).toContain("Carrier 59SC5");
    expect(page).toContain(`Last visit: ${formatDate(visitedAt, "UTC", false)}`);
    expect(page).toContain(`Next tune-up due: ${formatMonth(addMonths(visitedAt, 12), "UTC")}`);
    expect(page).toContain("No visits yet.");
    expect(page).toContain("Looked after by Test Heating.");
    expect(page).toContain("Maintained with Brownie");
  });

  it("leads with the provider when every system has the same one", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.owner.id)).get("/home")).text();
    expect(page).toContain('<div class="brand"><strong>Test Heating</strong></div>');
  });

  it("says so when no home is linked yet", async () => {
    const person = await addPerson();
    const page = await (await (await signedInAs(person.id)).get("/home")).text();
    expect(page).toContain(`No home is linked to ${person.email} yet.`);
    expect(page).toContain("Ask your service provider to send you an invite.");
  });
});

describe("the owner's system page (spec section 8.4, step 5)", () => {
  it("leads with the provider, and has the Call button and the way back to their systems", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.owner.id)).get(`/s/${home.thingId}`)).text();
    expect(page).toContain('<div class="brand"><strong>Test Heating</strong></div>');
    expect(page).toContain('href="tel:7145550100"');
    expect(page).toContain("Call (714) 555-0100");
    expect(page).toContain('<a href="/home">All your systems</a>');
    expect(page).toContain("Maintained with Brownie");
    expect(page).toContain("History");
  });

  it("gives the provider's tech none of that", async () => {
    const home = await ownedHome();
    const page = await (await (await signedInAs(home.techId)).get(`/s/${home.thingId}`)).text();
    expect(page).not.toContain('class="brand"');
    expect(page).not.toContain("tel:");
    expect(page).not.toContain('href="/home"');
  });
});

describe("the front page", () => {
  it("sends a signed-in person to their systems, and offers sign-in to anyone else", async () => {
    const person = await addPerson();
    const res = await (await signedInAs(person.id)).get("/");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/home");
    expect(await (await new Browser().get("/")).text()).toContain('href="/signin?next=%2F"');
  });
});
