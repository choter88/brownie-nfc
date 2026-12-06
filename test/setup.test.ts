import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setUpTag } from "../src/records/setup";
import { listKinds } from "../src/records/things";
import { getTag } from "../src/tags/registry";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, codeSentTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addPhoto, addProvider, addProviderWithThing } from "./seed";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

afterEach(() => vi.restoreAllMocks());

/** Simulates a tap on the tag and opens the link in this browser, as scanning the QR would. */
async function tap(browser: Browser, uid: string): Promise<void> {
  await browser.get((await simulateTap(env, BASE, uid))!);
}

async function uploadPhoto(browser: Browser): Promise<string> {
  const res = await browser.send("/photos", {
    method: "POST",
    body: JPEG,
    headers: { "content-type": "image/jpeg", origin: BASE },
  });
  return (await res.json<{ id: string }>()).id;
}

/** A signed-in tech standing at a blank tag, by default having just tapped it. */
async function techAtBlankTag(opts: { tapped?: boolean } = {}) {
  const providerId = await addProvider("Demo Heating & Air");
  const tech = await addPerson({ id: providerId, role: "tech" });
  const browser = await signedInAs(tech.id);
  const uid = await addBlankTag();
  if (opts.tapped !== false) await tap(browser, uid);
  return { providerId, techId: tech.id, browser, uid };
}

async function confirm(browser: Browser, uid: string, fields: Record<string, string> = {}): Promise<Response> {
  return browser.post(`/setup/${uid}`, {
    kind_id: FURNACE_V2,
    field_manufacturer: "Carrier",
    field_model: "59SC5",
    field_serial: "SN-777",
    field_year_made: "2019",
    unit_photo_id: await uploadPhoto(browser),
    label_photo_id: "",
    place: "new",
    new_place_label: "12 Oak Street",
    ...fields,
  });
}

const count = async (table: string) =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

describe("the setup page, by who is looking (spec section 7, rows 2 to 4)", () => {
  it("asks a visitor who is not signed in to sign in, and shows no form", async () => {
    const uid = await addBlankTag();
    const browser = new Browser();
    await tap(browser, uid);
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This tag is not set up yet.");
    expect(page).toContain(`href="/signin?next=%2Fsetup%2F${uid}"`);
    expect(page).not.toContain("Confirm setup");
  });

  it("tells a signed-in person who is not a shop member who they are, and offers another sign-in", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const uid = await addBlankTag();
    await tap(browser, uid);
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This tag is not set up yet.");
    expect(page).toContain(`You are signed in as ${person.email}.`);
    expect(page).toContain("Only a member of a service company can set up a tag.");
    expect(page).toContain(`name="next" value="/setup/${uid}"`);
    expect(page).toContain("Sign in as someone else");
    expect(page).not.toContain("Confirm setup");
  });

  it("signs that person out and sends them to sign in, on the way back to the tag", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    const uid = await addBlankTag();
    const out = await browser.post("/signout", { next: `/setup/${uid}` });
    expect(out.status).toBe(303);
    expect(out.headers.get("location")).toBe(`/signin?next=%2Fsetup%2F${uid}`);
    expect(browser.cookies.has("sid")).toBe(false);
  });

  it("does not offer another sign-in to a tech who only needs a fresh tap", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Tap the tag again to start.");
    expect(page).not.toContain("Sign in as someone else");
  });

  it("tells a tech without a tap pass that setup needs a tap", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Setting it up needs a fresh tap.");
    expect(page).not.toContain("Confirm setup");
  });

  it("shows a tech with a tap pass the setup form", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("Set up this tag");
    expect(page).toContain("Air conditioner");
    expect(page).toContain("Serial number");
    expect(page).toContain('data-photo="unit_photo_id"');
    expect(page).toContain("A new home");
    expect(page).toContain('<script src="/photo.js" defer="">');
  });

  it("marks each kind and the fields only some kinds have, so the stylesheet shows the chosen kind's", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain(`<option value="${FURNACE_V2}" class="k-furnace">Furnace</option>`);
    expect(page).toMatch(/<p class="only for-furnace for-air_conditioner for-heat_pump"><label>Filter size<input name="field_filter_size"/);
    // Fields every kind has are always shown.
    expect(page).toMatch(/<p><label>Model<input name="field_model"/);
  });

  it("offers the new install box, off by default", async () => {
    const { browser, uid } = await techAtBlankTag();
    const page = await (await browser.get(`/setup/${uid}`)).text();
    expect(page).toContain("This is a new install");
    expect(page).toMatch(/<input type="checkbox" name="new_install" value="1"\/>/);
  });
});

describe("confirming setup (spec section 8.2)", () => {
  it("creates the home, the system, the tag link, the grant and the setup entry together", async () => {
    const { browser, uid, providerId, techId } = await techAtBlankTag();
    const unit = await uploadPhoto(browser);
    const label = await uploadPhoto(browser);
    const res = await confirm(browser, uid, { unit_photo_id: unit, label_photo_id: label, field_serial: "" });

    expect(res.status).toBe(303);
    // A new home lands on its handoff page, so the system is found through the tag.
    expect(res.headers.get("location")).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    const thingId = (await getTag(env.DB, uid))!.thing_id!;
    expect(await getTag(env.DB, uid)).toMatchObject({ status: "active", thing_id: thingId });

    const thing = await env.DB.prepare("SELECT * FROM things WHERE id = ?").bind(thingId).first<Record<string, unknown>>();
    expect(thing).toMatchObject({
      kind_id: FURNACE_V2,
      name: "Furnace",
      unit_photo_id: unit,
      label_photo_id: label,
      service_provider_id: providerId,
      created_by_provider_id: providerId,
    });
    // An empty box is left out.
    expect(JSON.parse(thing!.details as string)).toEqual({ manufacturer: "Carrier", model: "59SC5", year_made: "2019" });

    const place = await env.DB.prepare("SELECT * FROM places WHERE id = ?").bind(thing!.place_id).first();
    expect(place).toMatchObject({ label: "12 Oak Street", owner_person_id: null, created_by_provider_id: providerId });

    const grant = await env.DB.prepare("SELECT * FROM grants WHERE thing_id = ?").bind(thingId).first();
    expect(grant).toMatchObject({ provider_id: providerId, scope: "service", granted_by: "setup", revoked_at: null });

    const pass = await env.DB.prepare("SELECT created_at FROM tap_passes WHERE tag_uid = ?").bind(uid).first<{ created_at: number }>();
    const log = await env.DB.prepare("SELECT * FROM logs WHERE thing_id = ?").bind(thingId).first<Record<string, unknown>>();
    expect(log).toMatchObject({
      type: "setup",
      author_person_id: techId,
      author_provider_id: providerId,
      verified_on_site: 1,
      tap_started_at: pass!.created_at,
    });
    expect(JSON.parse(log!.card as string)).toEqual({ tag_uid: uid, new_install: false });
  });

  it("records a new install on the setup entry", async () => {
    const { browser, uid } = await techAtBlankTag();
    await confirm(browser, uid, { new_install: "1" });
    const thingId = (await getTag(env.DB, uid))!.thing_id!;
    const log = await env.DB.prepare("SELECT card FROM logs WHERE thing_id = ? AND type = 'setup'").bind(thingId).first<{ card: string }>();
    expect(JSON.parse(log!.card)).toEqual({ tag_uid: uid, new_install: true });
  });

  it("keeps the filter size for a furnace and drops it for a water heater", async () => {
    const kinds = await listKinds(env.DB);
    const waterHeater = kinds.find((k) => k.slug === "water_heater")!.id;
    const details = async (fields: Record<string, string>) => {
      const { browser, uid } = await techAtBlankTag();
      await confirm(browser, uid, { field_filter_size: "16x25x1", ...fields });
      const row = await env.DB.prepare("SELECT details FROM things WHERE id = ?")
        .bind((await getTag(env.DB, uid))!.thing_id)
        .first<{ details: string }>();
      return JSON.parse(row!.details);
    };
    expect((await details({})).filter_size).toBe("16x25x1");
    expect(await details({ kind_id: waterHeater })).not.toHaveProperty("filter_size");
  });

  it("offers the tech's recent homes and adds a system to the one chosen", async () => {
    const { browser, uid } = await techAtBlankTag();
    await confirm(browser, uid);
    const placeId = (await env.DB.prepare("SELECT place_id FROM things WHERE id = ?")
      .bind((await getTag(env.DB, uid))!.thing_id)
      .first<{ place_id: string }>())!.place_id;

    const second = await addBlankTag();
    await tap(browser, second);
    const page = await (await browser.get(`/setup/${second}`)).text();
    expect(page).toContain(`value="${placeId}"`);
    expect(page).toContain("12 Oak Street (Furnace)");

    const res = await confirm(browser, second, { place: placeId });
    const thingId = res.headers.get("location")!.replace("/s/", "");
    const row = await env.DB.prepare("SELECT place_id FROM things WHERE id = ?").bind(thingId).first<{ place_id: string }>();
    expect(row?.place_id).toBe(placeId);
  });

  it("refuses a home that another provider created", async () => {
    const other = await addProviderWithThing();
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { place: other.placeId });
    expect(res.status).toBe(400);
    expect(await res.text()).toContain("Choose the home again.");
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("keeps what was typed and explains what is missing", async () => {
    const { browser, uid } = await techAtBlankTag();
    const res = await confirm(browser, uid, { unit_photo_id: "", field_model: "XR-15", new_install: "1" });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("Add a photo of the unit.");
    expect(page).toContain('value="XR-15"');
    expect(page).toMatch(/name="new_install" value="1" checked=""/);
  });

  it("asks for the kind, and for a year made with four digits", async () => {
    const { browser, uid } = await techAtBlankTag();
    expect(await (await confirm(browser, uid, { kind_id: "" })).text()).toContain("Choose what kind of system this is.");
    expect(await (await confirm(browser, uid, { field_year_made: "19" })).text()).toContain("four digits");
  });

  it("refuses a photo that someone else uploaded", async () => {
    const someone = await addPerson();
    const { browser, uid } = await techAtBlankTag();
    const refused = await addPhoto(someone.id);
    const res = await confirm(browser, uid, { unit_photo_id: refused });
    expect(res.status).toBe(400);
    const page = await res.text();
    expect(page).toContain("Take the photo of the unit again.");
    expect(page).not.toContain(refused);
  });

  it("makes one system when Confirm is pressed twice", async () => {
    const { browser, uid } = await techAtBlankTag();
    const unit = await uploadPhoto(browser);
    const invitesBefore = await count("invites");
    const first = await confirm(browser, uid, { unit_photo_id: unit });
    const second = await confirm(browser, uid, { unit_photo_id: unit });
    // The first press lands on the handoff page. The second finds the tag set up and goes to its system.
    expect(first.headers.get("location")).toMatch(/^\/handoff\//);
    expect(second.headers.get("location")).toBe(`/s/${(await getTag(env.DB, uid))!.thing_id}`);
    const row = await env.DB.prepare("SELECT count(*) AS n FROM things WHERE unit_photo_id = ?").bind(unit).first<{ n: number }>();
    expect(row?.n).toBe(1);
    expect(await count("invites")).toBe(invitesBefore + 1);
  });

  it("refuses to set up without a tap pass", async () => {
    const { browser, uid } = await techAtBlankTag({ tapped: false });
    const res = await confirm(browser, uid);
    expect(res.status).toBe(403);
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });

  it("writes nothing at all when one part of setup fails (spec section 12)", async () => {
    const { browser, uid } = await techAtBlankTag();
    const before = { places: await count("places"), things: await count("things"), grants: await count("grants") };
    vi.spyOn(console, "error").mockImplementation(() => {});
    await env.DB.prepare("ALTER TABLE logs RENAME TO logs_off").run();
    try {
      expect((await confirm(browser, uid)).status).toBe(500);
    } finally {
      await env.DB.prepare("ALTER TABLE logs_off RENAME TO logs").run();
    }
    expect({ places: await count("places"), things: await count("things"), grants: await count("grants") }).toEqual(before);
    expect((await getTag(env.DB, uid))?.status).toBe("blank");
  });
});

describe("other setup addresses", () => {
  it("sends a set-up tag's setup page to its system", async () => {
    const { tagUid, thingId } = await addProviderWithThing();
    const res = await new Browser().get(`/setup/${tagUid}`);
    expect(res.headers.get("location")).toBe(`/s/${thingId}`);
  });

  it("shows the neutral card for an unknown or retired tag", async () => {
    expect((await new Browser().get("/setup/FF00000000EEEE")).status).toBe(404);
    const uid = await addBlankTag();
    await env.DB.prepare("UPDATE tags SET status = 'retired' WHERE uid = ?").bind(uid).run();
    expect(await (await new Browser().get(`/setup/${uid}`)).text()).toContain("This tag is not active.");
  });
});

describe("tap, then sign in (spec sections 5.7 and 8.1)", () => {
  it("keeps the tap pass through sign-in, so the tech does not tap again", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const uid = await addBlankTag();
    const browser = new Browser();
    await tap(browser, uid);
    expect(await (await browser.get(`/setup/${uid}`)).text()).toContain("Sign in");

    const next = `/setup/${uid}`;
    await browser.post("/signin", { email: tech.email, next });
    const signedIn = await browser.post("/signin/code", { email: tech.email, code: codeSentTo(logSpy, tech.email), next });
    expect(signedIn.headers.get("location")).toBe(next);
    expect(await (await browser.get(next)).text()).toContain("Set up this tag");
  });
});

describe("setUpTag (spec section 8.2, step 6)", () => {
  it("writes nothing the second time for the same tag, even when called directly", async () => {
    const providerId = await addProvider();
    const tech = await addPerson({ id: providerId, role: "tech" });
    const uid = await addBlankTag();
    const [kind] = await listKinds(env.DB);
    const me = { personId: tech.id, email: tech.email, name: "Test person", providerId };
    const now = Date.now();
    const pass = { tag_uid: uid, counter: 1, created_at: now, expires_at: now + 60_000 };
    const setUp = async () =>
      setUpTag(env.DB, {
        uid,
        me,
        providerId,
        pass,
        kind,
        details: {},
        unitPhotoId: await addPhoto(tech.id),
        labelPhotoId: null,
        place: { label: "Second press" },
        newInstall: false,
      });

    expect(await setUp()).toMatch(/^[0-9a-f-]{36}$/);
    const tables = ["places", "things", "grants", "logs"];
    const before = await Promise.all(tables.map(count));
    expect(await setUp()).toBeNull();
    expect(await Promise.all(tables.map(count))).toEqual(before);
  });
});
