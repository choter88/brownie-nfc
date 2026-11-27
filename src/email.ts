// Sending email (spec sections 4.3 and 4.5). Locally, emails are printed to the terminal instead
// of being sent. Elsewhere they go to Resend with one plain HTTPS request.

import type { Bindings } from "./env";

export type Email = { to: string; subject: string; text: string };

/** True when the email was handed over for delivery. Never throws. */
export async function sendEmail(env: Pick<Bindings, "ENV" | "EMAIL_FROM" | "RESEND_API_KEY">, email: Email): Promise<boolean> {
  if (env.ENV === "local") {
    console.log(JSON.stringify({ event: "email", ...email }));
    return true;
  }
  if (!env.RESEND_API_KEY) {
    console.error(JSON.stringify({ event: "email_failed", reason: "RESEND_API_KEY is not set" }));
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: email.to, subject: email.subject, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return true;
    // Resend's reply says why, for example a sender address it does not accept. It never holds our text.
    console.error(JSON.stringify({ event: "email_failed", status: res.status, reply: (await res.text()).slice(0, 300) }));
  } catch (error) {
    console.error(JSON.stringify({ event: "email_failed", message: String(error) }));
  }
  return false;
}
