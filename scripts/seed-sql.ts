// The SQL that loads the demo provider and its two people (spec section 2.2). Kept apart from the
// command that runs it so a test can check it against a real database. Running it again with new
// values renames the provider or changes the addresses without creating anything twice.

export type DemoSeed = { providerName: string; techEmail: string; officeEmail: string };

/** Fixed, so every run updates the same provider. */
export const DEMO_PROVIDER_ID = "00000000-0000-4000-8000-0000000d0001";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

/** One statement per line, which is the form both `wrangler d1 execute --file` and D1's exec() accept. */
export function demoSeedSql(seed: DemoSeed, ids: { tech: string; office: string }, now: number): string {
  const name = seed.providerName.trim();
  const tech = seed.techEmail.trim().toLowerCase();
  const office = seed.officeEmail.trim().toLowerCase();
  if (!name || name.length > 80) throw new Error("The provider name must be 1 to 80 characters.");
  for (const email of [tech, office]) if (!EMAIL.test(email)) throw new Error(`Not an email address: ${email}`);
  if (tech === office) throw new Error("The tech and the office need different addresses.");

  const p = quote(DEMO_PROVIDER_ID);
  return [
    `INSERT INTO providers (id, name, contact_email, created_at) VALUES (${p}, ${quote(name)}, ${quote(office)}, ${now}) ON CONFLICT (id) DO UPDATE SET name = excluded.name, contact_email = excluded.contact_email;`,
    `INSERT INTO people (id, email, name, created_at) VALUES (${quote(ids.tech)}, ${quote(tech)}, 'Demo tech', ${now}) ON CONFLICT (email) DO NOTHING;`,
    `INSERT INTO people (id, email, name, created_at) VALUES (${quote(ids.office)}, ${quote(office)}, 'Demo office', ${now}) ON CONFLICT (email) DO NOTHING;`,
    // Membership is replaced rather than updated, so a changed address or role always wins.
    `DELETE FROM provider_members WHERE provider_id = ${p} OR person_id IN (SELECT id FROM people WHERE email IN (${quote(tech)}, ${quote(office)}));`,
    `INSERT INTO provider_members (provider_id, person_id, role, created_at) SELECT ${p}, id, 'tech', ${now} FROM people WHERE email = ${quote(tech)};`,
    `INSERT INTO provider_members (provider_id, person_id, role, created_at) SELECT ${p}, id, 'owner', ${now} FROM people WHERE email = ${quote(office)};`,
  ].join("\n");
}
