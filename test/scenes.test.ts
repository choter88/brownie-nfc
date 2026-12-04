// Spec section 13: the scenes end to end through the real routes, with the simulator playing the
// tag, and sign-in codes, invites and service requests read from the printed emails.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { simulateTap } from "../src/tags/simulator";
import { BASE, Browser, codeSentTo, emailsTo, signedInAs } from "./browser";
import { FURNACE_V2, addBlankTag, addPerson, addProvider } from "./seed";

afterEach(() => vi.restoreAllMocks());

describe("Phase 2 end to end", () => {
  it("a tech taps a blank tag, signs in, sets it up, taps again and logs a verified visit", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" }, "Demo tech");

    // The founder's laptop runs the simulator.
    const laptop = new Browser();
    await laptop.post("/sim/unlock", { token: "test-admin-token" });
    await laptop.post("/sim/tags", {});
    const uid = (await (await laptop.get("/sim")).text()).match(/FF[0-9A-F]{12}/)![0];
    const tapLink = async () => {
      const tapped = await laptop.post(`/sim/tags/${uid}/tap`, {});
      return BASE + `/1/${uid}` + new URL(BASE + tapped.headers.get("location")!).search;
    };

    // The tech's phone scans the first tap and lands on the setup page, not signed in.
    const phone = new Browser();
    expect((await phone.get(await tapLink())).headers.get("location")).toBe(`/setup/${uid}`);
    expect(await (await phone.get(`/setup/${uid}`)).text()).toContain("Sign in");

    // Sign in with an emailed code, then back to setup with the tap pass still valid.
    await phone.post("/signin", { email: tech.email, next: `/setup/${uid}` });
    await phone.post("/signin/code", { email: tech.email, code: codeSentTo(logSpy, tech.email), next: `/setup/${uid}` });
    const form = await (await phone.get(`/setup/${uid}`)).text();
    expect(form).toContain("Set up this tag");
    const furnace = form.match(/<option value="([^"]+)"[^>]*>Furnace<\/option>/)![1];

    const photo = await phone.send("/photos", {
      method: "POST",
      body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9]),
      headers: { "content-type": "image/jpeg", origin: BASE },
    });
    const { id: unitPhotoId } = await photo.json<{ id: string }>();
    const setUp = await phone.post(`/setup/${uid}`, {
      kind_id: furnace,
      field_manufacturer: "Lennox",
      field_model: "EL296V",
      field_serial: "5819K12345",
      field_year_made: "2018",
      unit_photo_id: unitPhotoId,
      label_photo_id: "",
      place: "new",
      new_place_label: "40 Elm Road",
    });
    // A new home lands on the handoff page. Its Skip button leads to the system.
    const handoff = setUp.headers.get("location")!;
    expect(handoff).toMatch(/^\/handoff\/[0-9A-F]{64}$/);
    const systemPage = (await (await phone.get(handoff)).text()).match(/href="(\/s\/[0-9a-f-]{36})">Skip</)![1];

    // A later visit: tap again, type a note, confirm the card.
    expect((await phone.get(await tapLink())).headers.get("location")).toBe(systemPage);
    const page = await (await phone.get(systemPage)).text();
    expect(page).toContain("5819K12345");
    expect(page).toContain("Verified on site.");

    const card = await (await phone.post(`${systemPage}/log/draft`, { note: "Annual service. Replaced the filter.", photo_id: "" })).text();
    const draftId = card.match(/name="draft_id" value="([^"]+)"/)![1];
    const saved = await phone.post(`${systemPage}/logs`, {
      draft_id: draftId,
      note: "Annual service. Replaced the filter.",
      photo_id: "",
      summary: "Annual service",
      work_done: "Replaced the filter",
      parts: "",
      follow_up: "",
    });
    expect(saved.headers.get("location")).toBe(systemPage);

    const history = await (await phone.get(systemPage)).text();
    expect(history).toContain("Annual service");
    expect(history.indexOf("Visit</strong>")).toBeLessThan(history.indexOf("Tag placed</strong>"));

    // The log time the pilot measures (spec section 14) is there to be read.
    const log = await env.DB.prepare("SELECT created_at - tap_started_at AS ms FROM logs WHERE id = ?")
      .bind(draftId)
      .first<{ ms: number }>();
    expect(log!.ms).toBeGreaterThanOrEqual(0);
  });
});

describe("the homeowner side end to end (scenes 3 to 5)", () => {
  it("a tech hands a new install over by email, the homeowner claims it and asks for service, and the office sees it all", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" }, "Demo tech");
    const officeMember = await addPerson({ id: providerId, role: "owner" }, "Demo office");
    const officeEmail = (await env.DB.prepare("SELECT contact_email FROM providers WHERE id = ?").bind(providerId).first<{ contact_email: string }>())!
      .contact_email;
    const pat = "pat@example.com";

    // Scene 1, shortened: the tech sets up a new install and types the homeowner's email.
    const techPhone = await signedInAs(tech.id);
    const uid = await addBlankTag();
    await techPhone.get((await simulateTap(env, BASE, uid))!);
    const photo = await techPhone.send("/photos", {
      method: "POST",
      body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9]),
      headers: { "content-type": "image/jpeg", origin: BASE },
    });
    const setUp = await techPhone.post(`/setup/${uid}`, {
      kind_id: FURNACE_V2,
      field_manufacturer: "Lennox",
      field_model: "EL296V",
      unit_photo_id: (await photo.json<{ id: string }>()).id,
      label_photo_id: "",
      place: "new",
      new_place_label: "40 Elm Road",
      owner_email: pat,
      new_install: "1",
    });
    expect(await (await techPhone.get(setUp.headers.get("location")!)).text()).toContain(`Invite emailed to ${pat}.`);

    // Scene 3: the homeowner opens the emailed link on their own phone, and signs in for the first time.
    const claimLink = emailsTo(logSpy, pat)[0].text.match(/http:\/\/localhost(\/claim\/[0-9A-F]{64})/)![1];
    const homePhone = new Browser();
    expect(await (await homePhone.get(claimLink)).text()).toContain("Demo Heating &amp; Air put a smart tag on your furnace.");
    expect((await homePhone.post(claimLink, {})).headers.get("location")).toBe(`/signin?next=${encodeURIComponent(claimLink)}`);
    await homePhone.post("/signin", { email: pat, next: claimLink });
    const coded = await homePhone.post("/signin/code", { email: pat, code: codeSentTo(logSpy, pat), next: claimLink });
    expect(coded.headers.get("location")).toBe(`/signin/name?next=${encodeURIComponent(claimLink)}`);
    expect((await homePhone.post("/signin/name", { name: "Pat Lee", next: claimLink })).headers.get("location")).toBe(claimLink);
    expect((await homePhone.post(claimLink, {})).headers.get("location")).toBe("/home");

    const home = await (await homePhone.get("/home")).text();
    expect(home).toContain("40 Elm Road");
    expect(home).toContain("Lennox EL296V");
    const systemPage = home.match(/href="(\/s\/[0-9a-f-]{36})"/)![1];
    const system = await (await homePhone.get(systemPage)).text();
    expect(system).toContain("Installed by Demo Heating &amp; Air on");
    expect(system).toContain("Warranty registration due by");
    expect(system).toContain("Tag placed</strong>");

    // A tap by the owner lands on the system and its history, not on a list of homes.
    expect((await homePhone.get((await simulateTap(env, BASE, uid))!)).headers.get("location")).toBe(systemPage);

    // Scene 4: the homeowner asks for service, and the office gets an email it can reply to.
    const form = await (await homePhone.get(`${systemPage}/request`)).text();
    const requestId = form.match(/name="request_id" value="([^"]+)"/)![1];
    await homePhone.post(`${systemPage}/request`, { request_id: requestId, message: "The furnace is short cycling.", phone: "" });
    const request = emailsTo(logSpy, officeEmail)[0];
    expect(request.subject).toBe("Service request: Furnace, 40 Elm Road");
    expect(request.text).toContain("The furnace is short cycling.");
    expect(request.replyTo).toBe(pat);
    expect(await (await homePhone.get("/home")).text()).toContain("Service request sent to Demo Heating &amp; Air on");

    // Scene 5: the office sees the warranty registration falling due, the claimed home and the request.
    const officeLaptop = await signedInAs(officeMember.id);
    expect((await officeLaptop.get("/")).headers.get("location")).toBe("/provider");
    const officePage = await (await officeLaptop.get("/provider")).text();
    expect(officePage).toContain("warranty registration due by");
    expect(officePage).toContain("40 Elm Road");
    expect(officePage).toContain("Claimed by the homeowner.");
    expect(await (await officeLaptop.get(systemPage)).text()).toContain("The furnace is short cycling.");

    // Anyone else who taps the same tag sees the public card, and nothing private.
    const stranger = new Browser();
    await stranger.get((await simulateTap(env, BASE, uid))!);
    const card = await (await stranger.get(systemPage)).text();
    expect(card).toContain("Your home? Ask Demo Heating &amp; Air to send you an invite.");
    expect(card).not.toContain("short cycling");
    expect(card).not.toContain("40 Elm Road");
    expect(card).not.toContain(pat);
  });
});
