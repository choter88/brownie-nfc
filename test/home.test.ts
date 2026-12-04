import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";

describe("home page", () => {
  it("renders with security headers and no caching", async () => {
    const res = await app.request("http://localhost/", {}, env);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Brownie");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("redirects plain HTTP to HTTPS outside local", async () => {
    const res = await app.request("http://example.com/", {}, { ...env, ENV: "demo" });
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://example.com/");
  });
});
