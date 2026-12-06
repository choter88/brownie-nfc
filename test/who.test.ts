import { env } from "cloudflare:workers";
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

  it("keeps the security headers and the renewed session cookie on a page whose footer it fills", async () => {
    const person = await addPerson();
    const browser = await signedInAs(person.id);
    // A session last used two days ago, so this visit renews it and sends the cookie again.
    await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE person_id = ?").bind(Date.now() - 2 * 86_400_000, person.id).run();

    const res = await browser.get("/signin");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<footer class="who">Homeowner</footer>');
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.getSetCookie().some((line) => line.startsWith("sid="))).toBe(true);

    // Every security header a signed-out page gets, this page gets too, unchanged.
    const signedOut = await new Browser().get("/");
    const security = [
      "content-security-policy",
      "strict-transport-security",
      "x-frame-options",
      "x-content-type-options",
      "referrer-policy",
      "cross-origin-opener-policy",
      "cross-origin-resource-policy",
    ];
    for (const name of security) {
      expect(signedOut.headers.get(name), name).not.toBeNull();
      expect(res.headers.get(name), name).toBe(signedOut.headers.get(name));
    }
  });

  it("cannot be used to add markup, even by a shop name that tries to close the footer", async () => {
    const providerId = await addProvider("<script>alert(1)</script></footer><i>");
    const tech = await addPerson({ id: providerId, role: "tech" });
    const page = await (await (await signedInAs(tech.id)).get("/signin")).text();
    expect(page).not.toContain("<script>alert(1)");
    expect(page).not.toContain("</footer><i>");
    expect(page).toContain("&lt;script&gt;alert(1)&lt;/script&gt;&lt;/footer&gt;&lt;i&gt;");
  });

  it("says nothing to a visitor who is not signed in", async () => {
    expect(await smallPrint(new Browser(), "/")).toBe("");
  });
});
