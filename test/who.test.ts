import { describe, expect, it } from "vitest";
import { Browser, signedInAs } from "./browser";
import { addPerson, addProvider } from "./seed";

/** What the footer of this page says. An empty string when it says nothing, undefined when there is no footer. */
const smallPrint = async (browser: Browser, path: string) =>
  (await (await browser.get(path)).text()).match(/<footer class="who">(.*?)<\/footer>/)?.[1];

describe("the small print that says who is signed in (demo spec section 18)", () => {
  it("names a tech and their shop, with the shop's name escaped", async () => {
    const providerId = await addProvider("Demo Heating & Air");
    const tech = await addPerson({ id: providerId, role: "tech" });
    expect(await smallPrint(await signedInAs(tech.id), "/signin")).toBe("Tech, Demo Heating &amp; Air");
  });

  it("calls the shop's owner the office", async () => {
    const providerId = await addProvider("Oak Street Heating");
    const owner = await addPerson({ id: providerId, role: "owner" });
    expect(await smallPrint(await signedInAs(owner.id), "/signin")).toBe("Office, Oak Street Heating");
  });

  it("calls anyone who is not a shop member a homeowner, on each page that knows who they are", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    expect(await smallPrint(browser, "/signin")).toBe("Homeowner");
    expect(await smallPrint(browser, "/home")).toBe("Homeowner");
  });

  it("says nothing to a visitor who is not signed in", async () => {
    expect(await smallPrint(new Browser(), "/")).toBe("");
  });
});
