import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { deriveTagKey, tagKeyFromMaster } from "../src/tags/keys";

// Spec Appendix A.3. These values are frozen. Once real tags exist, changing any of them
// means shipped tags stop verifying. Never edit the expected values.
const MASTER_HEX = "000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F";
const MASTER = hexToBytes(MASTER_HEX);

describe("tagKeyFromMaster (key derivation version 1)", () => {
  it.each([
    [0, "04DE5F1EACC040", 0, "E351093DB682FBC8FCA7DC80B6378C15"],
    [0, "04DE5F1EACC040", 1, "C4C23121B19AF6FB773C1BD5409085C6"],
    [1, "04DE5F1EACC040", 1, "4BD8E3EFB6678F9C16C5BB94B5B844FB"],
    [0, "041E3C8A2D6B80", 1, "0ED56691DC938747CEDEC047612696AA"],
  ])("version %i, UID %s, slot %i", async (version, uid, slot, expected) => {
    expect(bytesToHex(await tagKeyFromMaster(MASTER, version, hexToBytes(uid), slot))).toBe(expected);
  });

  it("rejects a bad master, UID, slot or version", async () => {
    const uid = hexToBytes("04DE5F1EACC040");
    await expect(tagKeyFromMaster(new Uint8Array(16), 0, uid, 1)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 0, hexToBytes("04DE5F"), 1)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 0, uid, 5)).rejects.toThrow();
    await expect(tagKeyFromMaster(MASTER, 256, uid, 1)).rejects.toThrow();
  });
});

describe("deriveTagKey (spec section 5.6)", () => {
  const uid = hexToBytes("04DE5F1EACC040");

  it("uses the version 0 master outside production", async () => {
    const key = await deriveTagKey({ ENV: "demo", TAG_MASTER_V0: MASTER_HEX }, 0, uid, 1);
    expect(bytesToHex(key)).toBe("C4C23121B19AF6FB773C1BD5409085C6");
  });

  it("refuses key version 0 in production", async () => {
    await expect(deriveTagKey({ ENV: "production", TAG_MASTER_V0: MASTER_HEX }, 0, uid, 1)).rejects.toThrow(
      /production/,
    );
  });

  it("refuses key version 0 when ENV is mistyped or missing", async () => {
    const bad = (e: unknown) => e as Parameters<typeof deriveTagKey>[0];
    await expect(deriveTagKey(bad({ ENV: "prod", TAG_MASTER_V0: MASTER_HEX }), 0, uid, 1)).rejects.toThrow(/production/);
    await expect(deriveTagKey(bad({ TAG_MASTER_V0: MASTER_HEX }), 0, uid, 1)).rejects.toThrow(/production/);
  });

  it("ignores whitespace around the master", async () => {
    const key = await deriveTagKey({ ENV: "local", TAG_MASTER_V0: MASTER_HEX + "\n" }, 0, uid, 1);
    expect(bytesToHex(key)).toBe("C4C23121B19AF6FB773C1BD5409085C6");
  });

  it("fails clearly when the master is not set", async () => {
    await expect(deriveTagKey({ ENV: "local" }, 0, uid, 1)).rejects.toThrow(/TAG_MASTER_V0/);
  });

  it("fails for a key version it does not know", async () => {
    await expect(deriveTagKey({ ENV: "local", TAG_MASTER_V0: MASTER_HEX }, 7, uid, 1)).rejects.toThrow(/version 7/);
  });
});
