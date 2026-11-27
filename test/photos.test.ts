import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { Browser, signedInAs } from "./browser";
import { addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

function upload(browser: Browser, body: Uint8Array, origin = browser.base): Promise<Response> {
  return browser.send("/photos", { method: "POST", body, headers: { "content-type": "image/jpeg", origin } });
}

/** Puts a file in R2 for a photo row that a seed helper created. */
const storeFile = (id: string) => env.PHOTOS.put(id, JPEG);

describe("POST /photos (spec sections 9 and 11)", () => {
  it("stores a JPEG from a signed-in person and returns its id", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const res = await upload(await signedInAs(person.id), JPEG);
    expect(res.status).toBe(201);
    const { id } = await res.json<{ id: string }>();

    const row = await env.DB.prepare("SELECT uploaded_by_person_id, bytes FROM photos WHERE id = ?").bind(id).first();
    expect(row).toEqual({ uploaded_by_person_id: person.id, bytes: JPEG.length });
    expect(new Uint8Array(await (await env.PHOTOS.get(id))!.arrayBuffer())).toEqual(JPEG);
  });

  it("refuses a signed-in person who is not a provider's tech", async () => {
    const person = await addPerson();
    const res = await upload(await signedInAs(person.id), JPEG);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Only a provider's tech can add photos." });
  });

  it("refuses someone who is not signed in", async () => {
    expect((await upload(new Browser(), JPEG)).status).toBe(401);
  });

  it("refuses an upload sent from another site", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    expect((await upload(await signedInAs(person.id), JPEG, "https://evil.example")).status).toBe(403);
  });

  it("refuses a file that is not a JPEG", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const res = await upload(await signedInAs(person.id), new TextEncoder().encode("<svg></svg>"));
    expect(res.status).toBe(415);
    expect(await res.json()).toEqual({ error: "Only JPEG photos can be added." });
  });

  it("refuses a photo over 2 MB", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    big.set(JPEG);
    expect((await upload(await signedInAs(person.id), big)).status).toBe(413);
  });

  it("turns away a person who uploads far more than 20 photos a minute", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const browser = await signedInAs(person.id);
    const statuses: number[] = [];
    for (let i = 0; i < 50; i++) statuses.push((await upload(browser, JPEG)).status);
    expect(statuses[0]).toBe(201);
    // Even if the run crosses a one-minute window, at most 40 of 50 can pass.
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThanOrEqual(10);
  });
});

describe("GET /photo/:id (spec section 7)", () => {
  async function seeded() {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const owner = await addPerson();
    const thing = await addThing({ providerId, techId: tech.id, ownerId: owner.id, labelPhoto: true });
    await storeFile(thing.unitPhotoId);
    await storeFile(thing.labelPhotoId!);
    const other = await addProviderWithThing();
    return { tech, owner, thing, otherTech: other.techId };
  }

  const status = async (browser: Browser, id: string) => (await browser.get(`/photo/${id}`)).status;

  it("shows the unit photo to anyone, as a JPEG", async () => {
    const { thing } = await seeded();
    const res = await new Browser().get(`/photo/${thing.unitPhotoId}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("shows the label photo only to the provider with the grant and the owner", async () => {
    const { tech, owner, thing, otherTech } = await seeded();
    const label = thing.labelPhotoId!;
    expect(await status(new Browser(), label)).toBe(404);
    expect(await status(await signedInAs(otherTech), label)).toBe(404);
    expect(await status(await signedInAs(tech.id), label)).toBe(200);
    expect(await status(await signedInAs(owner.id), label)).toBe(200);
  });

  it("shows a log photo only to the provider that wrote the entry and the owner", async () => {
    const { tech, owner, thing, otherTech } = await seeded();
    const uploaded = await upload(await signedInAs(tech.id), JPEG);
    const { id } = await uploaded.json<{ id: string }>();
    const providerId = (await env.DB.prepare("SELECT provider_id FROM provider_members WHERE person_id = ?").bind(tech.id).first<{ provider_id: string }>())!.provider_id;
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, photo_ids, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, '{}', ?, 0, ?)`,
    )
      .bind(crypto.randomUUID(), thing.thingId, tech.id, providerId, JSON.stringify([id]), Date.now())
      .run();

    expect(await status(new Browser(), id)).toBe(404);
    expect(await status(await signedInAs(otherTech), id)).toBe(404);
    expect(await status(await signedInAs(tech.id), id)).toBe(200);
    expect(await status(await signedInAs(owner.id), id)).toBe(200);
  });

  it("shows a photo not yet attached only to the person who uploaded it", async () => {
    const person = await addPerson({ id: await addProvider(), role: "tech" });
    const someone = await addPerson();
    const { id } = await (await upload(await signedInAs(person.id), JPEG)).json<{ id: string }>();
    expect(await status(await signedInAs(person.id), id)).toBe(200);
    expect(await status(await signedInAs(someone.id), id)).toBe(404);
    expect(await status(new Browser(), id)).toBe(404);
  });

  it("returns 404 for a photo that does not exist", async () => {
    expect(await status(new Browser(), "no-such-photo")).toBe(404);
  });
});
