import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { getTag, registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

const BASE = "http://localhost";
const UID = "FF00000000E1";

describe("failures never show a bare error", () => {
  it("still redirects a valid tap when storing the pass fails", async () => {
    const uid = UID + "01";
    await registerTag(env.DB, uid, 0, "simulated");
    const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
    const mac = bytesToHex(await expectedMac(key, hexToBytes(uid), 5));

    await env.DB.prepare("ALTER TABLE tap_passes RENAME TO tap_passes_off").run();
    try {
      const res = await app.request(
        formatTagLink(BASE, uid, 5, mac),
        { headers: { "cf-connecting-ip": "10.2.0.1" } },
        env,
      );
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe(`/setup/${uid}`);
      expect(res.headers.get("set-cookie")).toBeNull();
    } finally {
      await env.DB.prepare("ALTER TABLE tap_passes_off RENAME TO tap_passes").run();
    }
    expect((await getTag(env.DB, uid))?.last_counter).toBe(5);
  });

  it("shows an apology page when something unexpected breaks", async () => {
    const broken = { ...env, TAP_LIMITER: { limit: async () => { throw new Error("limiter down"); } } };
    const res = await app.request(
      formatTagLink(BASE, UID + "02"),
      { headers: { "cf-connecting-ip": "10.2.0.2" } },
      broken,
    );
    expect(res.status).toBe(500);
    expect(await res.text()).toContain("Something went wrong");
  });

  it("shows a not-found page", async () => {
    const res = await app.request(`${BASE}/no-such-page`, {}, env);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });
});
