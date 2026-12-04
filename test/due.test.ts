import { describe, expect, it } from "vitest";
import { formatMonth } from "../src/pages/format";
import { addMonths, nextDueAt, warrantyDueAt, type ServiceFacts } from "../src/records/due";

const DAY = 86_400_000;
/** A moment in UTC, with a time of day so tests see that the time is kept. */
const at = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day, 15, 30);
const facts: ServiceFacts = {
  service_every_months: 12,
  created_at: at(2026, 3, 10),
  last_visit_at: null,
  new_install: false,
  registered_at: null,
};

describe("addMonths", () => {
  it("keeps the day of the month and the time of day", () => {
    expect(addMonths(at(2026, 3, 10), 12)).toBe(at(2027, 3, 10));
  });

  it("uses the last day when the later month is shorter", () => {
    expect(addMonths(at(2026, 1, 31), 1)).toBe(at(2026, 2, 28));
    expect(addMonths(at(2028, 2, 29), 12)).toBe(at(2029, 2, 28));
  });

  it("crosses into the next year", () => {
    expect(addMonths(at(2026, 11, 30), 3)).toBe(at(2027, 2, 28));
  });
});

describe("nextDueAt (spec section 6)", () => {
  it("counts the interval from setup when there is no visit", () => {
    expect(nextDueAt(facts)).toBe(at(2027, 3, 10));
  });

  it("counts from the latest visit", () => {
    expect(nextDueAt({ ...facts, last_visit_at: at(2026, 9, 1) })).toBe(at(2027, 9, 1));
  });

  it("gives no due date for a kind without an interval", () => {
    expect(nextDueAt({ ...facts, service_every_months: null })).toBeNull();
  });
});

describe("warrantyDueAt (spec section 6)", () => {
  it("is 60 days after setup for a new install", () => {
    expect(warrantyDueAt({ ...facts, new_install: true })).toBe(facts.created_at + 60 * DAY);
  });

  it("is gone once the warranty is registered", () => {
    expect(warrantyDueAt({ ...facts, new_install: true, registered_at: at(2026, 4, 1) })).toBeNull();
  });

  it("does not apply to a system that is not a new install", () => {
    expect(warrantyDueAt(facts)).toBeNull();
  });
});

describe("formatMonth", () => {
  it("shows the month and year", () => {
    expect(formatMonth(at(2027, 10, 15), "UTC")).toBe("October 2027");
  });

  it("uses the viewer's time zone", () => {
    expect(formatMonth(Date.UTC(2027, 9, 1, 2), "America/Los_Angeles")).toBe("September 2027");
  });
});
