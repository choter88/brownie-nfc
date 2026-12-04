import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addPerson, addProviderWithThing } from "./seed";

type KindRow = { slug: string; version: number; definition: string };

describe("kinds (spec section 6)", () => {
  it("seeds six kinds at version 1, each with the same four fields", async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds WHERE version = 1 ORDER BY rowid").all<KindRow>();
    expect(results.map((k) => k.slug)).toEqual([
      "furnace",
      "air_conditioner",
      "heat_pump",
      "water_heater",
      "boiler",
      "other",
    ]);
    for (const kind of results) {
      expect(kind.version).toBe(1);
      expect(JSON.parse(kind.definition).fields.map((f: { key: string }) => f.key)).toEqual([
        "manufacturer",
        "model",
        "serial",
        "year_made",
      ]);
    }
  });
});

describe("kinds version 2 (spec section 6)", () => {
  const v2 = async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds WHERE version = 2 ORDER BY rowid").all<KindRow>();
    return Object.fromEntries(results.map((k) => [k.slug, JSON.parse(k.definition)]));
  };

  it("adds all six kinds at version 2 and keeps version 1", async () => {
    expect(Object.keys(await v2())).toEqual(["furnace", "air_conditioner", "heat_pump", "water_heater", "boiler", "other"]);
    const v1 = await env.DB.prepare("SELECT count(*) AS n FROM kinds WHERE version = 1").first<{ n: number }>();
    expect(v1?.n).toBe(6);
  });

  it("adds Filter size to furnace, air conditioner and heat pump only", async () => {
    const kinds = await v2();
    for (const [slug, definition] of Object.entries(kinds)) {
      const keys = definition.fields.map((f: { key: string }) => f.key);
      const withFilter = ["furnace", "air_conditioner", "heat_pump"].includes(slug);
      expect(keys).toEqual(["manufacturer", "model", "serial", "year_made", ...(withFilter ? ["filter_size"] : [])]);
    }
    expect(kinds.furnace.fields[4]).toEqual({ key: "filter_size", label: "Filter size" });
  });

  it("gives every kind but Other a 12 month interval and three or four quick checks", async () => {
    for (const [slug, definition] of Object.entries(await v2())) {
      if (slug === "other") {
        expect(definition.service_every_months).toBeUndefined();
        expect(definition.quick_checks).toBeUndefined();
      } else {
        expect(definition.service_every_months).toBe(12);
        expect(definition.quick_checks.length).toBeGreaterThanOrEqual(3);
        expect(definition.quick_checks.length).toBeLessThanOrEqual(4);
      }
    }
  });

  it("carries the gas line on furnace, boiler and water heater only", async () => {
    const gas = "If you smell gas, leave the home and call your gas company.";
    for (const [slug, definition] of Object.entries(await v2())) {
      expect(definition.warning).toBe(["furnace", "boiler", "water_heater"].includes(slug) ? gas : undefined);
    }
  });

  it("uses no em dashes in any text a homeowner sees", async () => {
    const { results } = await env.DB.prepare("SELECT definition FROM kinds").all<{ definition: string }>();
    for (const kind of results) expect(kind.definition).not.toMatch(/—/);
  });
});

describe("warranty registration (spec section 8.6)", () => {
  it("allows one warranty_registered entry per system", async () => {
    const { thingId, techId } = await addProviderWithThing();
    const other = await addProviderWithThing();
    const mark = (id: string, thing: string, person: string) =>
      env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
         VALUES (?, ?, 'warranty_registered', ?, '{}', 0, 1)`,
      )
        .bind(id, thing, person)
        .run();
    await mark("w1", thingId, techId);
    await mark("w2", thingId, techId);
    await env.DB.prepare(
      `INSERT OR REPLACE INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
       VALUES ('w4', ?, 'warranty_registered', ?, '{}', 0, 1)`,
    )
      .bind(thingId, techId)
      .run();
    const { results } = await env.DB.prepare("SELECT id FROM logs WHERE thing_id = ? AND type = 'warranty_registered'").bind(thingId).all();
    expect(results).toEqual([{ id: "w1" }]);
    await mark("w3", other.thingId, other.techId);
  });
});

describe("indexes (Phase 3a)", () => {
  it("indexes systems by home, homes by owner and sessions by person", async () => {
    const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'index'").all<{ name: string }>();
    expect(results.map((r) => r.name)).toEqual(expect.arrayContaining(["things_by_place", "places_by_owner", "sessions_by_person"]));
  });
});

describe("logs are append-only (spec section 6)", () => {
  it("ignores INSERT OR REPLACE over an existing entry", async () => {
    const { thingId } = await addProviderWithThing();
    const log = await env.DB.prepare("SELECT id, card FROM logs WHERE thing_id = ?").bind(thingId).first<{ id: string; card: string }>();
    await env.DB.prepare(
      `INSERT OR REPLACE INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
       SELECT id, thing_id, type, author_person_id, '{"rewritten":true}', 0, created_at FROM logs WHERE id = ?`,
    )
      .bind(log!.id)
      .run();
    const after = await env.DB.prepare("SELECT card, verified_on_site FROM logs WHERE id = ?").bind(log!.id).first();
    expect(after).toEqual({ card: log!.card, verified_on_site: 1 });
  });

  it("rejects an UPDATE", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE logs SET raw_note = 'changed' WHERE thing_id = ?").bind(thingId).run(),
    ).rejects.toThrow(/append-only/);
  });

  it("rejects a DELETE", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(env.DB.prepare("DELETE FROM logs WHERE thing_id = ?").bind(thingId).run()).rejects.toThrow(
      /append-only/,
    );
    const row = await env.DB.prepare("SELECT count(*) AS n FROM logs WHERE thing_id = ?").bind(thingId).first<{ n: number }>();
    expect(row?.n).toBe(1);
  });

  it("requires a correction to name the entry it corrects", async () => {
    const { thingId, techId } = await addProviderWithThing();
    await expect(
      env.DB.prepare(
        `INSERT INTO logs (id, thing_id, type, author_person_id, card, verified_on_site, created_at)
         VALUES ('c1', ?, 'correction', ?, '{}', 0, 1)`,
      )
        .bind(thingId, techId)
        .run(),
    ).rejects.toThrow();
  });
});

describe("tags point only at real systems", () => {
  it("refuses to link a tag to a system that does not exist", async () => {
    const { tagUid } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE tags SET thing_id = 'no-such-thing' WHERE uid = ?").bind(tagUid).run(),
    ).rejects.toThrow(/FOREIGN KEY/);
  });

  it("refuses an active tag with no system and a blank tag with one", async () => {
    const { tagUid, thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare("UPDATE tags SET thing_id = NULL WHERE uid = ?").bind(tagUid).run(),
    ).rejects.toThrow();
    await expect(env.DB.prepare("UPDATE tags SET status = 'blank' WHERE uid = ?").bind(tagUid).run()).rejects.toThrow();
    expect(thingId).toBeTruthy();
  });

  it("allows only one active tag per system", async () => {
    const { thingId } = await addProviderWithThing();
    await expect(
      env.DB.prepare(
        "INSERT INTO tags (uid, key_version, source, status, thing_id, created_at) VALUES ('FFBB0000000001', 0, 'simulated', 'active', ?, 1)",
      )
        .bind(thingId)
        .run(),
    ).rejects.toThrow(/UNIQUE/);
  });
});

describe("people", () => {
  it("stores email addresses in lowercase only", async () => {
    await expect(
      env.DB.prepare("INSERT INTO people (id, email, created_at) VALUES ('p1', 'Someone@Example.com', 1)").run(),
    ).rejects.toThrow();
    expect((await addPerson()).email).toMatch(/^person\d+@example\.com$/);
  });

  it("lets a person work for one provider at most", async () => {
    const { providerId, techId } = await addProviderWithThing();
    await env.DB.prepare("INSERT INTO providers (id, name, contact_email, created_at) VALUES ('other', 'Other', 'o@example.com', 1)").run();
    await expect(
      env.DB.prepare("INSERT INTO provider_members (provider_id, person_id, role, created_at) VALUES ('other', ?, 'tech', 1)")
        .bind(techId)
        .run(),
    ).rejects.toThrow(/UNIQUE/);
    expect(providerId).toBeTruthy();
  });
});
