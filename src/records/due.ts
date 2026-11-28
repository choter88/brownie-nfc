// Next due and warranty registration (spec section 6). Both are worked out from the history when a
// page needs them, and never stored.

const DAY = 86_400_000;
const WARRANTY_DAYS = 60;

/** The same day of the month, months later, in UTC. A day the later month lacks becomes its last day. */
export function addMonths(ms: number, months: number): number {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d.getTime();
}

/** What next due and warranty registration are worked out from. ThingRecord has these fields. */
export type ServiceFacts = {
  /** From the kind's definition. Null for a kind without an interval, and for every version 1 kind. */
  service_every_months: number | null;
  /** When the system was set up. Setup writes the system and its setup entry with the same time. */
  created_at: number;
  last_visit_at: number | null;
  new_install: boolean;
  registered_at: number | null;
};

/** The latest visit, or setup when there is none, plus the kind's interval. Null for a kind without one. */
export function nextDueAt(f: ServiceFacts): number | null {
  return f.service_every_months ? addMonths(f.last_visit_at ?? f.created_at, f.service_every_months) : null;
}

/** For a new install not yet registered, 60 days after setup. Otherwise null. */
export function warrantyDueAt(f: ServiceFacts): number | null {
  return f.new_install && f.registered_at === null ? f.created_at + WARRANTY_DAYS * DAY : null;
}
