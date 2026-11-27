import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addPerson, addProviderWithThing } from "./seed";

describe("kinds (spec section 6)", () => {
  it("seeds six kinds at version 1, each with the same four fields", async () => {
    const { results } = await env.DB.prepare("SELECT slug, version, definition FROM kinds ORDER BY rowid").all<{
      slug: string;
      version: number;
      definition: string;
    }>();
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
