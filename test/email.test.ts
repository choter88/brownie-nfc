import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "../src/email";

const email = { to: "tech@example.com", subject: "123456 is your sign-in code", text: "Your code is 123456." };
const demo = { ENV: "demo", EMAIL_FROM: env.EMAIL_FROM, RESEND_API_KEY: "re_test_key" };

afterEach(() => vi.restoreAllMocks());

describe("sendEmail (spec section 4.5)", () => {
  it("prints the email locally and sends nothing", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await sendEmail(env, email)).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(JSON.parse(logSpy.mock.calls[0][0] as string)).toEqual({ event: "email", ...email });
  });

  it("posts to Resend outside local", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    expect(await sendEmail(demo, email)).toBe(true);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(init.body as string)).toEqual({
      from: "Brownie <onboarding@resend.dev>",
      to: email.to,
      subject: email.subject,
      text: email.text,
    });
  });

  it("sends the HTML version and the reply-to address when they are given", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    await sendEmail(demo, { ...email, html: "<p>Hello</p>", replyTo: "office@example.com" });
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toMatchObject({ html: "<p>Hello</p>", reply_to: "office@example.com" });
  });

  it("passes on a key that stops a repeat from being sent twice, and keeps the subject on one line", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"id":"abc"}', { status: 200 }));
    await sendEmail(demo, { ...email, subject: "Service request: Furnace,\r\n12 Oak Street", idempotencyKey: "request-1" });
    const [, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("request-1");
    expect(JSON.parse(init.body as string).subject).toBe("Service request: Furnace, 12 Oak Street");
  });

  it("reports a refusal from Resend as not sent, without logging the email itself", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"message":"not allowed"}', { status: 403 }));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail(demo, email)).toBe(false);
    const logged = String(errorSpy.mock.calls[0][0]);
    expect(logged).toContain("not allowed");
    expect(logged).not.toContain("123456");
  });

  it("asks again while Resend is still sending a first request with the same key", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response('{"name":"concurrent_idempotent_requests"}', { status: 409 }))
      .mockResolvedValueOnce(new Response('{"id":"abc"}', { status: 200 }));
    expect(await sendEmail(demo, { ...email, idempotencyKey: "request-1" })).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const keys = fetchSpy.mock.calls.map(([, init]) => ((init as RequestInit).headers as Record<string, string>)["Idempotency-Key"]);
    expect(keys).toEqual(["request-1", "request-1"]);
  });

  it("does not ask again when the same key came with different contents", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response('{"name":"invalid_idempotent_request"}', { status: 409 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail(demo, { ...email, idempotencyKey: "request-1" })).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("reports a network failure as not sent", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail(demo, email)).toBe(false);
  });

  it("does not try to send without an API key", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendEmail({ ...demo, RESEND_API_KEY: undefined }, email)).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
