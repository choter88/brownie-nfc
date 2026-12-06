import { describe, expect, it } from "vitest";
import { accessFor, canSeePhoto, looksAfterHome, worksForProvider, type Access, type ThingFacts } from "../src/access";
import type { TapPass } from "../src/tags/pass";

// Plain data only. Each test in the first block is one row of the table in spec section 7.
const TAG = "FF0000000000A1";
const pass = (tag_uid: string): TapPass => ({ tag_uid, counter: 5, created_at: 1, expires_at: 2 });
const tech = { personId: "tech-1", providerId: "provider-a" };
const otherTech = { personId: "tech-2", providerId: "provider-b" };
const homeowner = { personId: "owner-1", providerId: null };
const someone = { personId: "someone-1", providerId: null };
const thing: ThingFacts = { owner_person_id: "owner-1", grant_provider_ids: ["provider-a"], tag_uid: TAG };

const none = { providerId: null, canLog: false, verifiedOnSite: false, canRequestService: false };
const minimal: Access = { view: "minimal", ...none };

describe("looksAfterHome (spec section 6, an unclaimed place)", () => {
  it("is true only for a member of the provider that created the home", () => {
    const home = { created_by_provider_id: "provider-a" };
    expect(looksAfterHome(tech, home)).toBe(true);
    expect(looksAfterHome(otherTech, home)).toBe(false);
    expect(looksAfterHome(homeowner, home)).toBe(false);
    expect(looksAfterHome(null, home)).toBe(false);
  });
});

describe("worksForProvider", () => {
  it("is true for a provider's member, and false for anyone else", () => {
    expect(worksForProvider(tech)).toBe(true);
    expect(worksForProvider(homeowner)).toBe(false);
    expect(worksForProvider(null)).toBe(false);
  });
});

describe("accessFor: one test per row of spec section 7", () => {
  it("row 1: not signed in, active tag, by tap or QR: minimal card", () => {
    expect(accessFor(null, { thing }, pass(TAG))).toEqual(minimal);
    expect(accessFor(null, { thing }, null)).toEqual(minimal);
  });

  it("row 2: not signed in, or signed in but not a provider's tech, blank tag: not set up yet", () => {
    expect(accessFor(null, { blankTag: TAG }, pass(TAG))).toEqual({ view: "not_set_up", ...none });
    expect(accessFor(someone, { blankTag: TAG }, pass(TAG))).toEqual({ view: "not_set_up", ...none });
  });

  it("row 3: signed-in tech, blank tag, valid tap pass for that tag: setup screen", () => {
    expect(accessFor(tech, { blankTag: TAG }, pass(TAG))).toEqual({ view: "setup", ...none, providerId: "provider-a" });
  });

  it("row 4: signed-in tech, blank tag, no valid pass: setup needs a tap", () => {
    expect(accessFor(tech, { blankTag: TAG }, null)).toEqual({ view: "setup_needs_tap", ...none });
    expect(accessFor(tech, { blankTag: TAG }, pass("FF0000000000B2"))).toEqual({ view: "setup_needs_tap", ...none });
  });

  it("row 5: tech whose provider has a grant, valid tap pass: record, log verified on site", () => {
    expect(accessFor(tech, { thing }, pass(TAG))).toEqual({
      view: "provider",
      ...none,
      providerId: "provider-a",
      canLog: true,
      verifiedOnSite: true,
    });
  });

  it("row 6: same tech, no valid pass (QR or stale link): record, log not verified", () => {
    const expected = { view: "provider", ...none, providerId: "provider-a", canLog: true, verifiedOnSite: false };
    expect(accessFor(tech, { thing }, null)).toEqual(expected);
    expect(accessFor(tech, { thing }, pass("FF0000000000B2"))).toEqual(expected);
  });

  it("row 7: tech from another provider, or any other signed-in person: minimal card", () => {
    expect(accessFor(otherTech, { thing }, pass(TAG))).toEqual(minimal);
    expect(accessFor(someone, { thing }, pass(TAG))).toEqual(minimal);
  });

  it("row 8: the person who owns the place: everything, can request service", () => {
    expect(accessFor(homeowner, { thing }, null)).toEqual({ view: "owner", ...none, canRequestService: true });
  });
});

describe("accessFor: rules behind the table", () => {
  it("checks ownership before provider membership", () => {
    const ownerWhoIsATech = { personId: "owner-1", providerId: "provider-a" };
    expect(accessFor(ownerWhoIsATech, { thing }, pass(TAG)).view).toBe("owner");
  });

  it("gives an unclaimed home's provider the record, and nobody the owner view", () => {
    const unclaimed = { ...thing, owner_person_id: null };
    expect(accessFor(tech, { thing: unclaimed }, null).view).toBe("provider");
    expect(accessFor(someone, { thing: unclaimed }, null)).toEqual(minimal);
  });

  it("gives nothing to a provider whose grant was revoked", () => {
    expect(accessFor(tech, { thing: { ...thing, grant_provider_ids: [] } }, pass(TAG))).toEqual(minimal);
  });
});

describe("canSeePhoto (spec section 7)", () => {
  const provider = accessFor(tech, { thing }, null);
  const owner = accessFor(homeowner, { thing }, null);
  const stranger = accessFor(null, { thing }, null);

  it("shows a unit photo to anyone with the system's link", () => {
    expect(canSeePhoto(null, { use: "unit", access: stranger })).toBe(true);
  });

  it("shows a label photo only to the owner and a provider with a grant", () => {
    expect(canSeePhoto(null, { use: "label", access: stranger })).toBe(false);
    expect(canSeePhoto(otherTech, { use: "label", access: accessFor(otherTech, { thing }, null) })).toBe(false);
    expect(canSeePhoto(tech, { use: "label", access: provider })).toBe(true);
    expect(canSeePhoto(homeowner, { use: "label", access: owner })).toBe(true);
  });

  it("shows a log photo only to the owner and the provider that wrote the entry", () => {
    expect(canSeePhoto(tech, { use: "log", access: provider, logProviderId: "provider-a" })).toBe(true);
    expect(canSeePhoto(tech, { use: "log", access: provider, logProviderId: "provider-b" })).toBe(false);
    expect(canSeePhoto(homeowner, { use: "log", access: owner, logProviderId: "provider-b" })).toBe(true);
    expect(canSeePhoto(null, { use: "log", access: stranger, logProviderId: "provider-a" })).toBe(false);
  });

  it("shows a photo not yet attached to anything only to the person who uploaded it", () => {
    expect(canSeePhoto(tech, { use: "none", uploadedBy: "tech-1" })).toBe(true);
    expect(canSeePhoto(otherTech, { use: "none", uploadedBy: "tech-1" })).toBe(false);
    expect(canSeePhoto(null, { use: "none", uploadedBy: "tech-1" })).toBe(false);
  });
});
