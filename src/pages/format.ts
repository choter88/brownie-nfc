import type { Context } from "hono";

/**
 * The viewer's time zone, as Cloudflare estimates it from their connection. Tests and local runs
 * have none, so dates there show in UTC.
 */
export function viewerTimeZone(c: Context): string {
  const zone = c.req.raw.cf?.timezone;
  return typeof zone === "string" ? zone : "UTC";
}

function format(ms: number, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(ms);
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(ms);
  }
}

/** For example "Nov 26, 2026, 3:04 PM", or "Nov 26, 2026" without the time. */
export function formatDate(ms: number, timeZone: string, withTime = true): string {
  return format(ms, timeZone, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
}

/** For example "October 2027". Next due dates show only the month and year (spec section 6). */
export function formatMonth(ms: number, timeZone: string): string {
  return format(ms, timeZone, { month: "long", year: "numeric" });
}
