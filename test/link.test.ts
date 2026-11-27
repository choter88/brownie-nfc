import { describe, expect, it } from "vitest";
import { formatTagLink, parseTagLink } from "../src/tags/link";

const q = (s: string) => new URLSearchParams(s);

describe("parseTagLink (spec section 5.1)", () => {
  it("reads an NFC link", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=94EED9EE65337086"))).toEqual({
      uid: "04DE5F1EACC040",
      counter: 61,
      mac: "94EED9EE65337086",
    });
  });

  it("accepts lowercase and normalizes to uppercase", () => {
    expect(parseTagLink("04de5f1eacc040", q("c=00003d&m=94eed9ee65337086"))).toEqual({
      uid: "04DE5F1EACC040",
      counter: 61,
      mac: "94EED9EE65337086",
    });
  });

  it("reads a QR link, which has no counter or MAC", () => {
    expect(parseTagLink("04DE5F1EACC040", q(""))).toEqual({ uid: "04DE5F1EACC040" });
  });

  it("treats a malformed or partial signature as a QR link", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=3D&m=94EED9EE65337086"))).toEqual({ uid: "04DE5F1EACC040" });
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D"))).toEqual({ uid: "04DE5F1EACC040" });
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=XYZ"))).toEqual({ uid: "04DE5F1EACC040" });
  });

  it("ignores unknown parameters", () => {
    expect(parseTagLink("04DE5F1EACC040", q("c=00003D&m=94EED9EE65337086&utm=x"))?.counter).toBe(61);
  });

  it("returns null when the UID is not 14 hex characters", () => {
    expect(parseTagLink("04DE5F1EACC0", q(""))).toBeNull();
    expect(parseTagLink("04DE5F1EACC04G", q(""))).toBeNull();
    expect(parseTagLink("", q(""))).toBeNull();
  });
});

describe("formatTagLink", () => {
  it("formats an NFC link with a six-character counter", () => {
    expect(formatTagLink("https://tags.example", "04DE5F1EACC040", 61, "94EED9EE65337086")).toBe(
      "https://tags.example/1/04DE5F1EACC040?c=00003D&m=94EED9EE65337086",
    );
  });

  it("formats a QR link", () => {
    expect(formatTagLink("https://tags.example/", "04DE5F1EACC040")).toBe("https://tags.example/1/04DE5F1EACC040");
  });

  it("round trips through parseTagLink", () => {
    const url = new URL(formatTagLink("https://tags.example", "FF0000000000AB", 0xabcdef, "0011223344556677"));
    expect(parseTagLink(url.pathname.split("/")[2], url.searchParams)).toEqual({
      uid: "FF0000000000AB",
      counter: 0xabcdef,
      mac: "0011223344556677",
    });
  });
});
