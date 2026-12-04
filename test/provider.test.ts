// Spec sections 8.7 and 9: the office page, with what is due in the next 60 days and the provider's homes.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser, signedInAs } from "./browser";
import { FURNACE_V2, OTHER_V2, addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

const DAY = 86_400_000;

/** A provider with a tech and an office member. `add` sets up a furnace at a new home. */
async function office() {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  const member = await addPerson({ id: providerId, role: "owner" });
  const add = (thing: { createdAt?: number; newInstall?: boolean; kindId?: string; ownerId?: string } = {}) =>
    addThing({ providerId, techId: tech.id, kindId: FURNACE_V2, ...thing });
  const page = async () => (await (await signedInAs(member.id)).get("/provider")).text();
  return { providerId, techId: tech.id, memberId: member.id, add, page };
}

/** The part of the office page that lists what is due. */
const dueList = (page: string) => page.slice(page.indexOf("Due in the next 60 days"), page.indexOf("<h2>Homes</h2>"));

describe("the office page, by who is looking (spec section 9)", () => {
  it("sends a visitor to sign in, and tells someone who works for no provider that the page is not theirs", async () => {
    const anonymous = await new Browser().get("/provider");
    expect(anonymous.status).toBe(302);
    expect(anonymous.headers.get("location")).toBe("/signin?next=%2Fprovider");

    const res = await (await signedInAs((await addPerson()).id)).get("/provider");
    expect(res.status).toBe(403);
    expect(await res.text()).toContain("This page is for service providers.");
  });

  it("is where the front page sends a provider's member, and the tech's system page links to it", async () => {
    const shop = await office();
    const home = await shop.add();
    const tech = await signedInAs(shop.techId);
    expect((await tech.get("/")).headers.get("location")).toBe("/provider");
    expect(await (await tech.get(`/s/${home.thingId}`)).text()).toContain('<a href="/provider">Homes and what is due</a>');
  });
});

describe("due in the next 60 days (spec section 8.7)", () => {
  it("lists tune-ups due within 60 days or already past, soonest first, and leaves out the rest", async () => {
    const shop = await office();
    const now = Date.now();
    const soon = await shop.add({ createdAt: now - 330 * DAY });
    const overdue = await shop.add({ createdAt: now - 400 * DAY });
    const later = await shop.add({ createdAt: now - 100 * DAY });
    const noInterval = await shop.add({ kindId: OTHER_V2, createdAt: now - 400 * DAY });

    const list = dueList(await shop.page());
    expect(list).toContain(`tune-up was due in ${formatMonth(addMonths(now - 400 * DAY, 12), "UTC")}`);
    expect(list).toContain(`tune-up due in ${formatMonth(addMonths(now - 330 * DAY, 12), "UTC")}`);
    expect(list.indexOf(overdue.thingId)).toBeGreaterThan(-1);
    expect(list.indexOf(overdue.thingId)).toBeLessThan(list.indexOf(soon.thingId));
    expect(list).not.toContain(later.thingId);
    expect(list).not.toContain(noInterval.thingId);
  });

  it("lists a new install's warranty registration until it is marked registered", async () => {
    const shop = await office();
    const now = Date.now();
    const fresh = await shop.add({ newInstall: true, createdAt: now - 10 * DAY });
    const late = await shop.add({ newInstall: true, createdAt: now - 70 * DAY });

    let list = dueList(await shop.page());
    expect(list).toContain(`warranty registration due by ${formatDate(now + 50 * DAY, "UTC", false)}`);
    expect(list).toContain(`warranty registration was due by ${formatDate(now - 10 * DAY, "UTC", false)}`);
    expect(list).toContain(fresh.thingId);

    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
       VALUES (?, ?, 'warranty_registered', ?, ?, '{}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), fresh.thingId, shop.techId, shop.providerId, now)
      .run();
    list = dueList(await shop.page());
    expect(list).not.toContain(fresh.thingId);
    expect(list).toContain(late.thingId);
  });

  it("says so when nothing is due", async () => {
    const shop = await office();
    await shop.add();
    expect(await shop.page()).toContain("Nothing is due in the next 60 days.");
  });
});

describe("the provider's homes (spec section 9)", () => {
  it("lists its homes with their systems, an invite button where nobody has claimed, and no other provider's homes", async () => {
    const shop = await office();
    const unclaimed = await shop.add();
    const claimed = await shop.add({ ownerId: (await addPerson()).id });
    // Due now, so a broken provider filter would put it in the due list.
    const others = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: Date.now() - 330 * DAY });

    const page = await shop.page();
    expect(page).toContain("<h1>Demo Heating &amp; Air</h1>");
    expect(page).toContain("12 Oak Street");
    expect(page).toContain(`<a href="/s/${unclaimed.thingId}">Furnace</a>`);
    expect(page).toContain(`action="/places/${unclaimed.placeId}/invite"`);
    expect(page).toContain("Invite the homeowner");
    expect(page).toContain("Claimed by the homeowner.");
    expect(page).not.toContain(`/places/${claimed.placeId}/invite`);
    expect(page).not.toContain(others.thingId);
    expect(page).not.toContain(others.placeId);
  });

  it("leaves out a system whose grant to this provider has ended, and keeps its other systems", async () => {
    const shop = await office();
    // Both due now, so a leak would show in the due list.
    const ended = await shop.add({ createdAt: Date.now() - 330 * DAY });
    const kept = await shop.add({ createdAt: Date.now() - 330 * DAY });
    await env.DB.prepare("UPDATE grants SET revoked_at = ? WHERE thing_id = ?").bind(Date.now(), ended.thingId).run();

    const page = await shop.page();
    expect(dueList(page)).toContain(kept.thingId);
    expect(page).toContain(`<a href="/s/${kept.thingId}">Furnace</a>`);
    expect(page).not.toContain(ended.thingId);
  });

  it("says so when the provider has no homes yet", async () => {
    const providerId = await addProvider();
    const member = await addPerson({ id: providerId, role: "owner" });
    expect(await (await (await signedInAs(member.id)).get("/provider")).text()).toContain("No homes yet.");
  });
});
