// The one place cookie settings live (spec section 11): HttpOnly, SameSite=Lax, set by the server,
// and Secure everywhere except on this computer, where the address is plain http.

import type { Context } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import type { AppEnv } from "./env";

export function setAppCookie(c: Context<AppEnv>, name: string, value: string, maxAgeSeconds: number, path = "/"): void {
  setCookie(c, name, value, {
    httpOnly: true,
    secure: c.env.ENV !== "local",
    sameSite: "Lax",
    path,
    maxAge: maxAgeSeconds,
  });
}

export function clearAppCookie(c: Context<AppEnv>, name: string, path = "/"): void {
  deleteCookie(c, name, { path, secure: c.env.ENV !== "local" });
}
