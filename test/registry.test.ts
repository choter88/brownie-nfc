import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { acceptCounter, getTag, registerTag } from "../src/tags/registry";

describe("tag registry", () => {
  it("returns null for a tag it does not know", async () => {
    expect(await getTag(env.DB, "FF000000000001")).toBeNull();
  });

  it("registers a blank tag with counter 0", async () => {
    await registerTag(env.DB, "FF000000000002", 0, "simulated");
    expect(await getTag(env.DB, "FF000000000002")).toMatchObject({
      uid: "FF000000000002",
      key_version: 0,
      source: "simulated",
      status: "blank",
      last_counter: 0,
      thing_id: null,
    });
  });

  it("refuses to register the same tag twice", async () => {
    await registerTag(env.DB, "FF000000000003", 0, "simulated");
    await expect(registerTag(env.DB, "FF000000000003", 0, "simulated")).rejects.toThrow();
  });

  it("refuses a UID that is not 14 characters", async () => {
    await expect(registerTag(env.DB, "FF0000", 0, "simulated")).rejects.toThrow();
  });
});

describe("acceptCounter (spec section 5.3, step 8)", () => {
  it("accepts a first counter and records it", async () => {
    await registerTag(env.DB, "FF000000000010", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000010", 1)).toBe(true);
    expect((await getTag(env.DB, "FF000000000010"))?.last_counter).toBe(1);
  });

  it("rejects the same counter the second time", async () => {
    await registerTag(env.DB, "FF000000000011", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000011", 4)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000011", 4)).toBe(false);
  });

  it("rejects a lower counter and keeps the higher one", async () => {
    await registerTag(env.DB, "FF000000000012", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000012", 9)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000012", 8)).toBe(false);
    expect((await getTag(env.DB, "FF000000000012"))?.last_counter).toBe(9);
  });

  it("accepts a counter that skips ahead", async () => {
    await registerTag(env.DB, "FF000000000013", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000013", 2)).toBe(true);
    expect(await acceptCounter(env.DB, "FF000000000013", 50)).toBe(true);
  });

  it("rejects counter 0, because a chip's first read is 1", async () => {
    await registerTag(env.DB, "FF000000000014", 0, "simulated");
    expect(await acceptCounter(env.DB, "FF000000000014", 0)).toBe(false);
  });

  it("lets only one of two simultaneous requests with the same counter win", async () => {
    await registerTag(env.DB, "FF000000000015", 0, "simulated");
    const results = await Promise.all([
      acceptCounter(env.DB, "FF000000000015", 5),
      acceptCounter(env.DB, "FF000000000015", 5),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("returns false for a tag that is not registered", async () => {
    expect(await acceptCounter(env.DB, "FF000000000099", 1)).toBe(false);
  });
});
