import { describe, expect, it } from "vitest";
import { bytesToHex, hexToBytes } from "../src/bytes";
import { aesCmac } from "../src/tags/cmac";

// RFC 4493 section 4 test vectors. Spec Appendix A.1. Never edit the expected values.
const KEY = hexToBytes("2B7E151628AED2A6ABF7158809CF4F3C");

describe("aesCmac", () => {
  it("handles an empty message", async () => {
    expect(bytesToHex(await aesCmac(KEY, new Uint8Array(0)))).toBe("BB1D6929E95937287FA37D129B756746");
  });

  it("handles exactly one block", async () => {
    const message = hexToBytes("6BC1BEE22E409F96E93D7E117393172A");
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("070A16B46B4D4144F79BDD9DD04A287C");
  });

  it("handles a message that is not a whole number of blocks", async () => {
    const message = hexToBytes(
      "6BC1BEE22E409F96E93D7E117393172AAE2D8A571E03AC9C9EB76FAC45AF8E5130C81C46A35CE411",
    );
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("DFA66747DE9AE63030CA32611497C827");
  });

  it("handles several whole blocks", async () => {
    const message = hexToBytes(
      "6BC1BEE22E409F96E93D7E117393172AAE2D8A571E03AC9C9EB76FAC45AF8E51" +
        "30C81C46A35CE411E5FBC1191A0A52EFF69F2445DF4F9B17AD2B417BE66C3710",
    );
    expect(bytesToHex(await aesCmac(KEY, message))).toBe("51F0BEBF7E3B9D92FC49741779363CFE");
  });

  it("rejects a key that is not 16 bytes", async () => {
    await expect(aesCmac(new Uint8Array(15), new Uint8Array(0))).rejects.toThrow();
  });
});
