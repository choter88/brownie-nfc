import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { accessFor } from "../src/access";
import { getThing, listKinds, logsFor, recentPlaces } from "../src/records/things";
import { FURNACE_V2, addPerson, addProvider, addProviderWithThing, addThing } from "./seed";

describe("listKinds", () => {
  it("lists the six kinds with their fields", async () => {
    const kinds = await listKinds(env.DB);
    expect(kinds.map((k) => k.name)).toEqual(["Furnace", "Air conditioner", "Heat pump", "Water heater", "Boiler", "Other"]);
    expect(kinds[0].fields[2]).toEqual({ key: "serial", label: "Serial number" });
  });

  it("offers version 2, with its filter size, interval, quick checks and gas line", async () => {
    const kinds = await listKinds(env.DB);
    const furnace = kinds.find((k) => k.slug === "furnace")!;
    expect(furnace.fields.map((f) => f.key)).toContain("filter_size");
    expect(furnace.service_every_months).toBe(12);
    expect(furnace.quick_checks).toHaveLength(4);
    expect(furnace.warning).toBe("If you smell gas, leave the home and call your gas company.");
    expect(kinds.find((k) => k.slug === "other")).toMatchObject({ service_every_months: null, quick_checks: [], warning: null });
  });
});

describe("getThing", () => {
  it("returns a system with its kind, home, provider, tag and grants", async () => {
    const seeded = await addProviderWithThing();
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing).toMatchObject({
      id: seeded.thingId,
      name: "Furnace",
      kind_name: "Furnace",
      details: { manufacturer: "Carrier", model: "59SC5", serial: "SN-12345", year_made: "2019" },
      place_id: seeded.placeId,
      place_label: "12 Oak Street",
      owner_person_id: null,
      service_provider_name: "Test Heating",
      tag_uid: seeded.tagUid,
      grant_provider_ids: [seeded.providerId],
      unit_photo_id: seeded.unitPhotoId,
      label_photo_id: null,
    });
    expect(thing!.fields).toHaveLength(4);
  });

  it("returns what next due, warranty and quick checks need, with version 1 leaving them empty", async () => {
    const seeded = await addProviderWithThing();
    expect(await getThing(env.DB, seeded.thingId)).toMatchObject({
      service_every_months: null,
      quick_checks: [],
      warning: null,
      installed_by: "Test Heating",
      new_install: false,
      last_visit_at: null,
      registered_at: null,
    });
  });

  it("reads the version 2 definition, the new install flag and the latest visit", async () => {
    const seeded = await addProviderWithThing({ kindId: FURNACE_V2, newInstall: true });
    for (const at of [1_000, 2_000]) {
      await env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, card, verified_on_site, created_at)
         VALUES (?, ?, 'visit', ?, ?, '{}', 0, ?)`,
      )
        .bind(crypto.randomUUID(), seeded.thingId, seeded.techId, seeded.providerId, at)
        .run();
    }
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing).toMatchObject({ service_every_months: 12, new_install: true, last_visit_at: 2_000, registered_at: null });
    expect(thing!.fields.map((f) => f.key)).toContain("filter_size");
    expect(thing!.quick_checks).toHaveLength(4);
  });

  it("leaves out a revoked grant and a retired tag", async () => {
    const seeded = await addProviderWithThing();
    await env.DB.prepare("UPDATE grants SET revoked_at = 1 WHERE thing_id = ?").bind(seeded.thingId).run();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(seeded.tagUid).run();
    const thing = await getThing(env.DB, seeded.thingId);
    expect(thing?.grant_provider_ids).toEqual([]);
    expect(thing?.tag_uid).toBeNull();
  });

  it("returns null for a system that does not exist", async () => {
    expect(await getThing(env.DB, "no-such-thing")).toBeNull();
  });
});

describe("logsFor (spec section 7)", () => {
  async function thingWithTwoProviders() {
    const seeded = await addProviderWithThing();
    const owner = await addPerson();
    await env.DB.prepare("UPDATE places SET owner_person_id = ? WHERE id = ?").bind(owner.id, seeded.placeId).run();
    const otherProvider = await addProvider("Other Heating");
    const otherTech = await addPerson({ id: otherProvider, role: "tech" });
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, 'their note', '{"summary":"their visit"}', 0, ?)`,
    )
      .bind(crypto.randomUUID(), seeded.thingId, otherTech.id, otherProvider, Date.now() + 1000)
      .run();
    return { ...seeded, ownerId: owner.id, thing: (await getThing(env.DB, seeded.thingId))! };
  }

  it("shows a provider only its own entries", async () => {
    const { thing, techId, providerId } = await thingWithTwoProviders();
    const logs = await logsFor(env.DB, thing.id, accessFor({ personId: techId, providerId }, { thing }, null));
    expect(logs.map((l) => l.type)).toEqual(["setup"]);
    expect(logs[0]).toMatchObject({ verified_on_site: true, provider_name: "Test Heating", photo_ids: [] });
  });

  it("shows the owner every entry, newest first, with real provider names", async () => {
    const { thing, ownerId } = await thingWithTwoProviders();
    const logs = await logsFor(env.DB, thing.id, accessFor({ personId: ownerId, providerId: null }, { thing }, null));
    expect(logs.map((l) => [l.provider_name, l.card.summary ?? null])).toEqual([
      ["Other Heating", "their visit"],
      ["Test Heating", null],
    ]);
  });

  it("shows a stranger nothing", async () => {
    const { thing } = await thingWithTwoProviders();
    expect(await logsFor(env.DB, thing.id, accessFor(null, { thing }, null))).toEqual([]);
  });

  it("shows nothing to a provider view that does not name its provider", async () => {
    const { thing, techId, providerId } = await thingWithTwoProviders();
    const access = accessFor({ personId: techId, providerId }, { thing }, null);
    expect(await logsFor(env.DB, thing.id, { ...access, providerId: null })).toEqual([]);
  });
});

describe("recentPlaces (spec section 8.2, step 5)", () => {
  it("lists the five homes this tech most recently set up a system in, with their systems", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const placeIds: string[] = [];
    for (let i = 0; i < 6; i++) placeIds.push((await addThing({ providerId, techId: tech.id })).placeId);

    const places = await recentPlaces(env.DB, tech.id);
    expect(places).toHaveLength(5);
    expect(places[0]).toMatchObject({ id: placeIds[5], label: "12 Oak Street", systems: "Furnace" });
    expect(places.map((p) => p.id)).not.toContain(placeIds[0]);
  });

  it("does not list another tech's homes", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const other = await addPerson({ id: providerId, role: "tech" });
    await addThing({ providerId, techId: other.id });
    expect(await recentPlaces(env.DB, tech.id)).toEqual([]);
  });
});
