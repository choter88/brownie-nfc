// The access rules (spec section 7). Every page and every action asks accessFor what the person
// may see and do. Nothing else in the code decides access.

import type { TapPass } from "./tags/pass";

/** The signed-in person, or null. providerId is the provider they work for, as owner or tech. */
export type Viewer = { personId: string; providerId: string | null } | null;

/** What the rules need to know about a system. ThingRecord from src/records/things.ts has these fields. */
export type ThingFacts = {
  /** The person who owns the home, or null until it is claimed. */
  owner_person_id: string | null;
  /** Providers with an active service grant on this system. */
  grant_provider_ids: string[];
  /** The active tag on this system, if any. */
  tag_uid: string | null;
};

export type Target = { blankTag: string } | { thing: ThingFacts };

export type Access = {
  /**
   * minimal:          the public card (spec section 7). The name is from before 2026-11-28
   * not_set_up:       "This tag is not set up yet."
   * setup_needs_tap:  a tech at a blank tag without a valid tap pass
   * setup:            the setup screen
   * provider:         the system's record and this provider's own entries
   * owner:            everything, with real provider names
   */
  view: "minimal" | "not_set_up" | "setup_needs_tap" | "setup" | "provider" | "owner";
  /** The provider this person acts for when setting up or logging. */
  providerId: string | null;
  /** May log a visit, and mark a new install's warranty registered (spec section 7, rows 5 and 6). */
  canLog: boolean;
  /** A visit logged now is marked verified on site. */
  verifiedOnSite: boolean;
  canRequestService: boolean;
};

const NOTHING = { providerId: null, canLog: false, verifiedOnSite: false, canRequestService: false };

/**
 * pass is the unexpired tap pass this request carries for the tag in question, as readTapPass
 * returns it, or null. A pass for any other tag counts as no pass.
 */
export function accessFor(viewer: Viewer, target: Target, pass: TapPass | null): Access {
  if ("blankTag" in target) {
    if (!viewer?.providerId) return { view: "not_set_up", ...NOTHING };
    if (pass?.tag_uid !== target.blankTag) return { view: "setup_needs_tap", ...NOTHING };
    return { view: "setup", ...NOTHING, providerId: viewer.providerId };
  }

  const { thing } = target;
  // Ownership is checked first, then provider membership.
  if (viewer && thing.owner_person_id === viewer.personId) {
    return { view: "owner", ...NOTHING, canRequestService: true };
  }
  if (viewer?.providerId && thing.grant_provider_ids.includes(viewer.providerId)) {
    const verified = pass !== null && thing.tag_uid !== null && pass.tag_uid === thing.tag_uid;
    return { view: "provider", ...NOTHING, providerId: viewer.providerId, canLog: true, verifiedOnSite: verified };
  }
  // Anyone else, including a tech from another provider, sees what a stranger sees.
  return { view: "minimal", ...NOTHING };
}

/** How a photo is used, as findPhotoUse in src/records/photos.ts reports it. */
export type PhotoUse =
  | { use: "none"; uploadedBy: string }
  | { use: "unit" | "label"; access: Access }
  | { use: "log"; access: Access; logProviderId: string | null };

/**
 * The unit photo is visible to anyone who has the system's link, so anyone can check a sticker is
 * on the equipment it claims. Label photos need the owner or a provider with a grant. A photo on a
 * log entry needs the owner or the provider that wrote the entry. A photo not yet attached to
 * anything is visible only to the person who uploaded it.
 */
export function canSeePhoto(viewer: Viewer, photo: PhotoUse): boolean {
  switch (photo.use) {
    case "none":
      return viewer?.personId === photo.uploadedBy;
    case "unit":
      return true;
    case "label":
      return photo.access.view === "owner" || photo.access.view === "provider";
    case "log":
      return (
        photo.access.view === "owner" ||
        (photo.access.view === "provider" && photo.access.providerId === photo.logProviderId)
      );
  }
}

/**
 * A home is looked after by the provider that created it (spec section 6). Its members may invite
 * the homeowner. They may not claim the home themselves.
 */
export function looksAfterHome(viewer: Viewer, home: { created_by_provider_id: string }): boolean {
  return !!viewer?.providerId && viewer.providerId === home.created_by_provider_id;
}

/** True for a member of a provider. The office page and the front page both ask this, so membership is decided in one place. */
export function worksForProvider(viewer: Viewer): boolean {
  return !!viewer?.providerId;
}
