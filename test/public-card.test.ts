// Spec section 13, "Public card": what anyone sees who is not the owner or the provider.

import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { formatMonth } from "../src/pages/format";
import { addMonths } from "../src/records/due";
import { Browser } from "./browser";
import { FURNACE_V2, addPerson, addProvider, addThing } from "./seed";

const DAY = 86_400_000;

/** A new install furnace with a filter size, a label photo and one visit, set up 30 days ago. */
async function furnace(provider: { phone?: string; logo?: string } = {}) {
  const createdAt = Date.now() - 30 * DAY;
  const providerId = await addProvider();
  const tech = await addPerson({ id: providerId, role: "tech" });
  const seeded = await addThing({ providerId, techId: tech.id, kindId: FURNACE_V2, newInstall: true, labelPhoto: true, createdAt });
  await env.DB.batch([
    env.DB.prepare("UPDATE providers SET phone = ?, logo = ? WHERE id = ?").bind(provider.phone ?? null, provider.logo ?? null, providerId),
    env.DB.prepare("UPDATE things SET details = json_set(details, '$.filter_size', '16x25x1') WHERE id = ?").bind(seeded.thingId),
  ]);
  const page = async () => (await new Browser().get(`/s/${seeded.thingId}`)).text();
  return { ...seeded, providerId, techId: tech.id, createdAt, page };
}

describe("the public card (spec section 7)", () => {
  it("shows the call link, the kind, manufacturer, model, filter size, next due month and quick checks", async () => {
    const { page, createdAt } = await furnace({ phone: "(714) 555-0100" });
    const html = await page();
    expect(html).toContain('href="tel:7145550100"');
    expect(html).toContain("Call (714) 555-0100");
    expect(html).toContain("<h1>Furnace</h1>");
    expect(html).toContain("Maintained with Brownie by Test Heating.");
    expect(html).toContain("Carrier");
    expect(html).toContain("59SC5");
    expect(html).toContain("16x25x1");
    expect(html).toContain(`Next tune-up due: ${formatMonth(addMonths(createdAt, 12), "UTC")}`);
    expect(html).toContain("Not working?");
    expect(html).toContain("If you smell gas, leave the home and call your gas company.");
    expect(html).toContain("Your home? Ask Test Heating to send you an invite.");
    expect(html).toContain("Sign in");
  });

  it("never shows the serial number, year made, an entry, the label photo, the home or the install and warranty lines", async () => {
    const { page, thingId, techId, providerId, labelPhotoId } = await furnace();
    await env.DB.prepare(
      `INSERT INTO logs (id, thing_id, type, author_person_id, author_provider_id, raw_note, card, verified_on_site, created_at)
       VALUES (?, ?, 'visit', ?, ?, 'Replaced the igniter.', '{"summary":"Replaced the igniter."}', 1, ?)`,
    )
      .bind(crypto.randomUUID(), thingId, techId, providerId, Date.now() - DAY)
      .run();
    const html = await page();
    expect(html).not.toContain("SN-12345");
    expect(html).not.toContain("Serial number");
    expect(html).not.toContain("Year made");
    expect(html).not.toContain("Replaced the igniter.");
    expect(html).not.toContain("History");
    expect(html).not.toContain(labelPhotoId!);
    expect(html).not.toContain("12 Oak Street");
    expect(html).not.toContain("Installed by");
    expect(html).not.toContain("Warranty registration");
  });

  it("shows no call link without a phone number, and the provider's name as text without a logo", async () => {
    const html = await (await furnace()).page();
    expect(html).not.toContain("tel:");
    expect(html).toContain("<strong>Test Heating</strong>");
  });

  it("shows the provider's logo when it has one, and ignores a name that is not a plain image file", async () => {
    expect(await (await furnace({ logo: "air-concepts.png" })).page()).toContain('<img src="/brand/air-concepts.png" alt="Test Heating"/>');
    expect(await (await furnace({ logo: "../secret.png" })).page()).not.toContain("/brand/");
  });
});
