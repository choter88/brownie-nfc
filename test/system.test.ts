import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatDate, formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, signedInAs } from "./browser";
import { FURNACE_V2, OTHER_V2, addPerson, addPhoto, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

async function tap(browser: Browser, uid: string): Promise<Response> {
  return browser.get((await simulateTap(env, BASE, uid))!);
}

async function uploadPhoto(browser: Browser): Promise<string> {
  const res = await browser.send("/photos", { method: "POST", body: JPEG, headers: { "content-type": "image/jpeg", origin: BASE } });
  return (await res.json<{ id: string }>()).id;
}

/** Writes a note, makes the card, and returns the card page's fields so a test can confirm them. */
async function draft(browser: Browser, thingId: string, note: string, photoId = ""): Promise<Record<string, string>> {
  const page = await (await browser.post(`/s/${thingId}/log/draft`, { note, photo_id: photoId })).text();
  const draftId = page.match(/name="draft_id" value="([^"]+)"/)![1];
  return { draft_id: draftId, note, photo_id: photoId, summary: note, work_done: "", parts: "", follow_up: "" };
}

const visits = async (thingId: string) =>
  (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'visit' ORDER BY rowid").bind(thingId).all<Record<string, unknown>>())
    .results;

describe("the system page, by who is looking (spec section 7, rows 1 and 5 to 8)", () => {
  it("row 1: shows a visitor who is not signed in the minimal card, by tap or QR", async () => {
    const { thingId, tagUid, unitPhotoId } = await addProviderWithThing();
    const browser = new Browser();
    expect((await tap(browser, tagUid)).headers.get("location")).toBe(`/s/${thingId}`);
    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain(`src="/photo/${unitPhotoId}"`);
    expect(page).toContain("Maintained with Brownie by Test Heating.");
    expect(page).toContain(`href="/signin?next=%2Fs%2F${thingId}"`);
    expect(page).not.toContain("SN-12345");
    expect(page).not.toContain("Make log card");
  });

  it("row 5: shows the provider's tech with a fresh tap the record, verified on site", async () => {
    const { thingId, tagUid, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await tap(browser, tagUid);
    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Verified on site.");
    expect(page).toContain("Make log card");
    expect(page).toContain("Tag placed");
  });

  it("row 6: shows the same tech arriving by QR the record, not verified on site", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const page = await (await (await signedInAs(techId)).get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Not verified on site. Tap the tag to mark this visit verified.");
    expect(page).toContain("Make log card");
  });

  it("row 7: shows a tech from another provider, or anyone else signed in, the minimal card", async () => {
    const { thingId, tagUid } = await addProviderWithThing();
    const other = await addProviderWithThing();
    for (const personId of [other.techId, (await addPerson()).id]) {
      const browser = await signedInAs(personId);
      await tap(browser, tagUid);
      const page = await (await browser.get(`/s/${thingId}`)).text();
      expect(page).toContain("Maintained with Brownie by Test Heating.");
      expect(page).not.toContain("SN-12345");
      expect(page).not.toContain("Sign in");
    }
  });

  it("row 8: shows the owner everything with provider names, and no log form", async () => {
    const { thingId, placeId } = await addProviderWithThing();
    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, placeId).run();
    const page = await (await (await signedInAs(owner.id)).get(`/s/${thingId}`)).text();
    expect(page).toContain("SN-12345");
    expect(page).toContain("Tag placed</strong>");
    expect(page).toContain(", Test Heating");
    expect(page).not.toContain("Make log card");
  });

  it("says so for a system that does not exist", async () => {
    const res = await new Browser().get("/s/no-such-system");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("This system was not found.");
  });
});

describe("logging a visit (spec section 8.3)", () => {
  it("ignores verified on site, tap time and provider sent in the form", async () => {
    const { thingId, techId, providerId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, {
      ...(await draft(browser, thingId, "Forged fields.")),
      verified_on_site: "1",
      tap_started_at: "1",
      author_provider_id: "someone-else",
    });
    const [log] = await visits(thingId);
    expect(log).toMatchObject({ verified_on_site: 0, tap_started_at: null, author_provider_id: providerId });
  });

  it("turns the note into a card the tech can check, with the note as its summary", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const page = await (await (await signedInAs(techId)).post(`/s/${thingId}/log/draft`, { note: "Replaced the filter." })).text();
    expect(page).toContain("Check the log card");
    expect(page).toMatch(/<textarea name="summary"[^>]*>Replaced the filter.<\/textarea>/);
    expect(page).toMatch(/name="draft_id" value="[0-9a-f-]{36}"/);
  });

  it("asks for a note before making a card", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const res = await (await signedInAs(techId)).post(`/s/${thingId}/log/draft`, { note: "  " });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Type a note about the visit first.");
  });

  it("saves a visit after a fresh tap as verified on site, with the tap's start time", async () => {
    const { thingId, tagUid, techId, providerId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await tap(browser, tagUid);
    const fields = await draft(browser, thingId, "Cleaned the burners.");
    const res = await browser.post(`/s/${thingId}/logs`, {
      ...fields,
      summary: "Cleaned burners",
      work_done: "Cleaned burners\n\n Checked flame ",
      parts: "Filter 16x25",
      follow_up: "Replace igniter next year",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);

    const pass = await env.DB.prepare("SELECT created_at FROM tap_passes WHERE tag_uid = ?").bind(tagUid).first<{ created_at: number }>();
    const [log] = await visits(thingId);
    expect(log).toMatchObject({
      author_person_id: techId,
      author_provider_id: providerId,
      raw_note: "Cleaned the burners.",
      verified_on_site: 1,
      tap_started_at: pass!.created_at,
    });
    expect(JSON.parse(log.card as string)).toEqual({
      summary: "Cleaned burners",
      work_done: ["Cleaned burners", "Checked flame"],
      parts: ["Filter 16x25"],
      follow_up: "Replace igniter next year",
    });

    const page = await (await browser.get(`/s/${thingId}`)).text();
    expect(page).toContain("Checked flame");
    expect(page).toContain("Follow-up: Replace igniter next year");
  });

  it("saves a visit without a tap as not verified, with no tap start time", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Checked the thermostat."));
    const [log] = await visits(thingId);
    expect(log).toMatchObject({ verified_on_site: 0, tap_started_at: null });
  });

  it("uses the note as the summary when the summary is left empty", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    await browser.post(`/s/${thingId}/logs`, { ...(await draft(browser, thingId, "Topped up refrigerant.")), summary: "" });
    expect(JSON.parse((await visits(thingId))[0].card as string).summary).toBe("Topped up refrigerant.");
  });

  it("attaches a photo the tech uploaded", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    const photoId = await uploadPhoto(browser);
    await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Photo of the new part.", photoId));
    expect(JSON.parse((await visits(thingId))[0].photo_ids as string)).toEqual([photoId]);
    expect(await (await browser.get(`/s/${thingId}`)).text()).toContain(`src="/photo/${photoId}"`);
  });

  it("refuses a photo someone else uploaded", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const someone = await addPerson();
    const browser = await signedInAs(techId);
    const res = await browser.post(`/s/${thingId}/logs`, await draft(browser, thingId, "Note.", await addPhoto(someone.id)));
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Take the photo again.");
    expect(await visits(thingId)).toHaveLength(0);
  });

  it("saves one entry when Confirm is pressed twice", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const browser = await signedInAs(techId);
    const fields = await draft(browser, thingId, "Twice.");
    expect((await browser.post(`/s/${thingId}/logs`, fields)).status).toBe(303);
    expect((await browser.post(`/s/${thingId}/logs`, fields)).status).toBe(303);
    expect(await visits(thingId)).toHaveLength(1);
  });

  it("lets nobody else make a card or log a visit", async () => {
    const { thingId } = await addProviderWithThing();
    const other = await addProviderWithThing();
    for (const browser of [new Browser(), await signedInAs(other.techId), await signedInAs((await addPerson()).id)]) {
      expect((await browser.post(`/s/${thingId}/log/draft`, { note: "x" })).status).toBe(403);
      const res = await browser.post(`/s/${thingId}/logs`, { draft_id: crypto.randomUUID(), note: "x", summary: "x" });
      expect(res.status).toBe(403);
    }
    expect(await visits(thingId)).toHaveLength(0);
  });
});

const DAY = 86_400_000;
/** Tests and this computer show dates in UTC. */
const month = (ms: number) => formatMonth(ms, "UTC");
const date = (ms: number) => formatDate(ms, "UTC", false);

async function addVisit(thing: { thingId: string; techId: string; providerId: string }, at: number): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
     VALUES (?, ?, 'visit', ?, ?, '{"summary":"Tune-up"}', 0, ?)`,
  )
    .bind(crypto.randomUUID(), thing.thingId, thing.techId, thing.providerId, at)
    .run();
}

async function claimedBy(placeId: string): Promise<Browser> {
  const owner = await addPerson();
  await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, placeId).run();
  return signedInAs(owner.id);
}

const pageFor = async (browser: Browser, thingId: string) => (await browser.get(`/s/${thingId}`)).text();

describe("next due (spec sections 6 and 13)", () => {
  it("counts 12 months from setup when there is no visit, for the provider and the owner", async () => {
    const setUpAt = Date.now() - 30 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: setUpAt });
    const line = `Next tune-up due: ${month(addMonths(setUpAt, 12))}`;
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(line);
    expect(await pageFor(await claimedBy(seeded.placeId), seeded.thingId)).toContain(line);
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("tune-up");
  });

  it("counts from the latest visit", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: Date.now() - 300 * DAY });
    const visitedAt = Date.now() - 100 * DAY;
    await addVisit(seeded, Date.now() - 200 * DAY);
    await addVisit(seeded, visitedAt);
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(`Next tune-up due: ${month(addMonths(visitedAt, 12))}`);
  });

  it("says when a tune-up date has passed", async () => {
    const setUpAt = Date.now() - 400 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, createdAt: setUpAt });
    expect(await pageFor(await signedInAs(seeded.techId), seeded.thingId)).toContain(`Tune-up was due in ${month(addMonths(setUpAt, 12))}.`);
  });

  it("shows no due date for a kind without an interval, or for a system set up on version 1", async () => {
    for (const thing of [{ kindId: OTHER_V2 }, {}]) {
      const seeded = await addProviderWithThing(thing);
      const page = await pageFor(await signedInAs(seeded.techId), seeded.thingId);
      expect(page).not.toContain("tune-up");
      expect(page).not.toContain("Not working?");
    }
  });
});

describe("quick checks (spec section 8.4, step 5)", () => {
  it("shows a version 2 furnace's gas line and checks to the owner and the provider, not to a stranger", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    for (const browser of [await signedInAs(seeded.techId), await claimedBy(seeded.placeId)]) {
      const page = await pageFor(browser, seeded.thingId);
      expect(page).toContain("Not working?");
      expect(page).toContain("If you smell gas, leave the home and call your gas company.");
      expect(page).toContain("Check that the furnace power switch is on.");
    }
    expect(await pageFor(new Browser(), seeded.thingId)).not.toContain("Not working?");
  });
});

describe("warranty registration (spec sections 8.6 and 13)", () => {
  const marks = async (thingId: string) =>
    (await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ? AND type = 'warranty_registered'").bind(thingId).all<Record<string, unknown>>())
      .results;

  it("shows nothing for a system that is not a new install", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2 });
    const page = await pageFor(await signedInAs(seeded.techId), seeded.thingId);
    expect(page).not.toContain("Installed by");
    expect(page).not.toContain("Warranty");
  });

  it("records Mark registered right after a tap as verified on site", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    const browser = await signedInAs(seeded.techId);
    await tap(browser, seeded.tagUid);
    expect((await browser.post(`/s/${seeded.thingId}/registered`, {})).status).toBe(303);
    expect((await marks(seeded.thingId))[0]).toMatchObject({ verified_on_site: 1 });
  });

  it("shows a new install's due date, and its provider marks it registered once", async () => {
    const setUpAt = Date.now() - 10 * DAY;
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true, createdAt: setUpAt });
    const browser = await signedInAs(seeded.techId);
    const before = await pageFor(browser, seeded.thingId);
    expect(before).toContain(`Installed by Test Heating on ${date(setUpAt)}.`);
    expect(before).toContain(`Warranty registration due by ${date(setUpAt + 60 * DAY)}.`);
    expect(before).toContain("Most manufacturers need registration within 60 days for the full warranty.");
    expect(before).toContain(`action="/s/${seeded.thingId}/registered"`);

    const res = await browser.post(`/s/${seeded.thingId}/registered`, {});
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/s/${seeded.thingId}`);
    expect((await browser.post(`/s/${seeded.thingId}/registered`, {})).status).toBe(303);

    const rows = await marks(seeded.thingId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ author_person_id: seeded.techId, author_provider_id: seeded.providerId, verified_on_site: 0 });

    const after = await pageFor(browser, seeded.thingId);
    expect(after).toContain(`Warranty registered on ${date(rows[0].created_at as number)}.`);
    expect(after).toContain("Warranty registered</strong>");
    expect(after).not.toContain("Warranty registration due by");
    expect(after).not.toContain("/registered");
  });

  it("shows the owner the warranty lines but no button", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    const page = await pageFor(await claimedBy(seeded.placeId), seeded.thingId);
    expect(page).toContain("Warranty registration due by");
    expect(page).not.toContain("/registered");
  });

  it("lets nobody else mark it, and writes nothing for a system that is not a new install", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    const other = await addProviderWithThing();
    for (const browser of [new Browser(), await signedInAs(other.techId), await claimedBy(seeded.placeId)]) {
      expect((await browser.post(`/s/${seeded.thingId}/registered`, {})).status).toBe(403);
    }
    expect(await marks(seeded.thingId)).toHaveLength(0);

    const plain = await addProviderWithThing({ kindId: FURNACE_V2 });
    expect((await (await signedInAs(plain.techId)).post(`/s/${plain.thingId}/registered`, {})).status).toBe(303);
    expect(await marks(plain.thingId)).toHaveLength(0);
  });
});
