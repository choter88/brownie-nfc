import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { expectedMac, verifyMac } from "../src/tags/sun";

// Spec Appendix A.2. Never edit the expected values.
const ZERO_KEY = new Uint8Array(16);

describe("expectedMac", () => {
  it("matches NXP AN12196 tables 2 and 4 (zero key, counter 61)", async () => {
    const mac = await expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), 61);
    expect(bytesToHex(mac)).toBe("94EED9EE65337086");
  });

  it("matches the community plain-mode vector (zero key, counter 6)", async () => {
    const mac = await expectedMac(ZERO_KEY, hexToBytes("041E3C8A2D6B80"), 6);
    expect(bytesToHex(mac)).toBe("4B00064004B0B3D3");
  });

  it("matches the spec's end-to-end example (derived key, counter 1)", async () => {
    const key = hexToBytes("C4C23121B19AF6FB773C1BD5409085C6");
    const mac = await expectedMac(key, hexToBytes("04DE5F1EACC040"), 1);
    expect(bytesToHex(mac)).toBe("1F143124FB896916");
  });

  it("rejects a UID that is not 7 bytes and a counter out of range", async () => {
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC0"), 1)).rejects.toThrow();
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), -1)).rejects.toThrow();
    await expect(expectedMac(ZERO_KEY, hexToBytes("04DE5F1EACC040"), 0x1000000)).rejects.toThrow();
  });
});

describe("verifyMac", () => {
  const uid = hexToBytes("04DE5F1EACC040");

  it("accepts the right MAC", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE65337086"))).toBe(true);
  });

  it("rejects a MAC with one bit changed", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE65337087"))).toBe(false);
  });

  it("rejects the right MAC for a different counter", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 62, hexToBytes("94EED9EE65337086"))).toBe(false);
  });

  it("rejects a MAC of the wrong length", async () => {
    expect(await verifyMac(ZERO_KEY, uid, 61, hexToBytes("94EED9EE653370"))).toBe(false);
  });
});
