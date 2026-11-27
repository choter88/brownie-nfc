import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { DEMO_PROVIDER_ID, demoSeedSql } from "../scripts/seed-sql";

const ids = { tech: "a1111111-1111-4111-8111-111111111111", office: "a2222222-2222-4222-8222-222222222222" };
const seed = { providerName: "Demo Heating & Air", techEmail: "Tech@Example.com", officeEmail: "tech+office@example.com" };

async function members() {
  const { results } = await env.DB.prepare(
    `SELECT pr.name AS provider, pr.contact_email, p.id, p.email, p.name, m.role
     FROM provider_members m JOIN people p ON p.id = m.person_id JOIN providers pr ON pr.id = m.provider_id
     ORDER BY m.role DESC`,
  ).all();
  return results;
}

describe("the demo seed (spec section 2.2)", () => {
  it("loads the provider, its tech and its office", async () => {
    await env.DB.exec(demoSeedSql(seed, ids, 1000));
    expect(await members()).toEqual([
      { provider: "Demo Heating & Air", contact_email: "tech+office@example.com", id: ids.tech, email: "tech@example.com", name: "Demo tech", role: "tech" },
      { provider: "Demo Heating & Air", contact_email: "tech+office@example.com", id: ids.office, email: "tech+office@example.com", name: "Demo office", role: "owner" },
    ]);
  });

  it("can be run again to rename the provider, without making anything twice", async () => {
    await env.DB.exec(demoSeedSql(seed, ids, 1000));
    await env.DB.exec(
      demoSeedSql({ ...seed, providerName: "Bob's Heating" }, { tech: "b1", office: "b2" }, 2000),
    );
    const rows = await members();
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.provider)).toEqual(["Bob's Heating", "Bob's Heating"]);
    expect(rows.map((r) => r.id)).toEqual([ids.tech, ids.office]);
    const count = await env.DB.prepare("SELECT count(*) AS n FROM providers WHERE id = ?").bind(DEMO_PROVIDER_ID).first<{ n: number }>();
    expect(count?.n).toBe(1);
  });

  it("refuses a missing name, a bad address, or one address for both people", () => {
    expect(() => demoSeedSql({ ...seed, providerName: " " }, ids, 1)).toThrow(/name/);
    expect(() => demoSeedSql({ ...seed, techEmail: "nobody" }, ids, 1)).toThrow(/email/);
    expect(() => demoSeedSql({ ...seed, officeEmail: "tech@example.com" }, ids, 1)).toThrow(/different/);
  });
});
