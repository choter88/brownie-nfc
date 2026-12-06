// The demo's three people (demo spec section 18). Their record numbers are fixed, like
// DEMO_PROVIDER_ID in scripts/seed-sql.ts, so "Tech" always means the same record. They are the
// three people in the demo database on 2026-12-05. Their addresses live only in that database.

export const DEMO_PEOPLE = {
  tech: { label: "Tech", personId: "5208668a-fce3-4be7-81cf-22bf0802428f" },
  homeowner: { label: "Homeowner", personId: "73ddb2ce-6d11-4835-8200-cc79e7144a43" },
  office: { label: "Office", personId: "7b3950b3-da20-4388-af3c-4a106db3f9f1" },
} as const;

export type DemoRole = keyof typeof DEMO_PEOPLE;

/** True only for the three names above. An inherited name such as "constructor" is not one of them. */
export function isDemoRole(value: string): value is DemoRole {
  return Object.hasOwn(DEMO_PEOPLE, value);
}
