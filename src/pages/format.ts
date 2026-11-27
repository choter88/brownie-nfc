import type { Context } from "hono";

/**
 * The viewer's time zone, as Cloudflare estimates it from their connection. Tests and local runs
 * have none, so dates there show in UTC.
 */
export function viewerTimeZone(c: Context): string {
  const zone = c.req.raw.cf?.timezone;
  return typeof zone === "string" ? zone : "UTC";
}

/** For example "Nov 26, 2026, 3:04 PM", or "Nov 26, 2026" without the time. */
export function formatDate(ms: number, timeZone: string, withTime = true): string {
  const options: Intl.DateTimeFormatOptions = withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" };
  try {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(ms);
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(ms);
  }
}
