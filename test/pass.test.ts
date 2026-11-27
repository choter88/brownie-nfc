import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import app from "../src/index";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey } from "../src/tags/keys";
import { formatTagLink } from "../src/tags/link";
import { registerTag } from "../src/tags/registry";
import { expectedMac } from "../src/tags/sun";

describe("tap pass housekeeping", () => {
  it("deletes expired passes when it issues a new one", async () => {
    const uid = "FF00000000D001";
    await registerTag(env.DB, uid, 0, "simulated");
    await env.DB.prepare(
      "INSERT INTO tap_passes (token_hash, tag_uid, counter, created_at, expires_at) VALUES ('OLD', ?, 1, 1, 2)",
    )
      .bind(uid)
      .run();

    const key = await deriveTagKey(env, 0, hexToBytes(uid), 1);
    const link = formatTagLink("http://localhost", uid, 2, bytesToHex(await expectedMac(key, hexToBytes(uid), 2)));
    const res = await app.request(link, { headers: { "cf-connecting-ip": "10.3.0.1" } }, env);
    expect(res.headers.get("set-cookie")).toMatch(/tap=/);

    const { results } = await env.DB.prepare("SELECT token_hash FROM tap_passes WHERE tag_uid = ?").bind(uid).all();
    expect(results).toHaveLength(1);
    expect(results[0].token_hash).not.toBe("OLD");
  });
});
