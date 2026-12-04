// Spec section 13: scenes 1 and 2 end to end through the real routes, with the simulator playing
// the tag and the sign-in code read from the printed email.

import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BASE, Browser, codeSentTo } from "./browser";
import { addPerson, addProvider } from "./seed";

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
