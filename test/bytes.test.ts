import { describe, expect, it } from "vitest";
import { bytesToHex, concatBytes, hexToBytes, randomToken, sha256Hex, timingSafeEqual } from "../src/bytes";

describe("bytes", () => {
  it("converts hex to bytes and back, in uppercase", () => {
    expect(Array.from(hexToBytes("00ff10"))).toEqual([0, 255, 16]);
    expect(bytesToHex(new Uint8Array([0, 255, 16]))).toBe("00FF10");
  });

  it("rejects hex that is odd length or not hex", () => {
    expect(() => hexToBytes("ABC")).toThrow();
    expect(() => hexToBytes("ZZ")).toThrow();
  });

  it("joins byte arrays in order", () => {
    expect(bytesToHex(concatBytes(hexToBytes("01"), hexToBytes(""), hexToBytes("0203")))).toBe("010203");
  });

  it("compares in constant time and treats different lengths as different", () => {
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("0102"))).toBe(true);
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("0103"))).toBe(false);
    expect(timingSafeEqual(hexToBytes("0102"), hexToBytes("01"))).toBe(false);
  });

  it("makes 32-byte random tokens that differ each time", () => {
    const a = randomToken();
    expect(a).toMatch(/^[0-9A-F]{64}$/);
    expect(randomToken()).not.toBe(a);
  });

  it("hashes text with SHA-256", async () => {
    expect(await sha256Hex("abc")).toBe("BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD");
  });
});
