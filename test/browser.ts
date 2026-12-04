// A small stand-in for a phone's browser in tests: it keeps cookies between requests, sends forms
// from this site's own address, and has its own connection address so rate limits never mix.

import { env } from "cloudflare:workers";
import type { MockInstance } from "vitest";
import app from "../src/index";
import { createSession } from "../src/signin/session";

export const BASE = "http://localhost";
let serial = 0;

export class Browser {
  cookies = new Map<string, string>();
  ip: string;

  constructor(
    public bindings: object = env,
    public base: string = BASE,
  ) {
    serial += 1;
    this.ip = `10.200.${Math.floor(serial / 250)}.${serial % 250}`;
  }

  get(path: string): Promise<Response> {
    return this.send(path, {});
  }

  post(path: string, fields: Record<string, string>): Promise<Response> {
    return this.send(path, {
      method: "POST",
      body: new URLSearchParams(fields),
      headers: { "content-type": "application/x-www-form-urlencoded", origin: this.base },
    });
  }

  async send(path: string, init: RequestInit): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("cf-connecting-ip", this.ip);
    if (this.cookies.size) headers.set("cookie", [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "));
    const url = path.startsWith("http") ? path : this.base + path;
    const res = await app.request(url, { ...init, headers }, this.bindings);
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(";");
      const [name, value] = pair.split("=");
      if (!value || /max-age=0/i.test(attributes.join(";"))) this.cookies.delete(name.trim());
      else this.cookies.set(name.trim(), value);
    }
    return res;
  }
}

/** A browser that is already signed in as this person. */
export async function signedInAs(personId: string): Promise<Browser> {
  const browser = new Browser();
  browser.cookies.set("sid", await createSession(env.DB, personId));
  return browser;
}

/** The code in the newest email printed for this address. Needs a spy on console.log. */
export function codeSentTo(logSpy: MockInstance, to: string): string {
  for (const [line] of [...logSpy.mock.calls].reverse()) {
    try {
      const email = JSON.parse(String(line));
      if (email.event === "email" && email.to === to) return email.text.match(/\d{6}/)[0];
    } catch {
      // Not an email line.
    }
  }
  throw new Error(`no email was printed for ${to}`);
}

export type PrintedEmail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/** Every email printed for this address, newest first. Needs a spy on console.log. */
export function emailsTo(logSpy: MockInstance, to: string): PrintedEmail[] {
  const found: PrintedEmail[] = [];
  for (const [line] of [...logSpy.mock.calls].reverse()) {
    try {
      const email = JSON.parse(String(line));
      if (email.event === "email" && email.to === to) found.push(email);
    } catch {
      // Not an email line.
    }
  }
  return found;
}
