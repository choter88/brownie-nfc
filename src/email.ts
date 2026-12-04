// Sending email (spec sections 4.3 and 4.5). Locally, emails are printed to the terminal instead
// of being sent. Elsewhere they go to Resend with one plain HTTPS request.

import type { Bindings } from "./env";

export type Email = {
  to: string;
  subject: string;
  text: string;
  /** An HTML version, for an email that shows a provider's logo. The text is always sent as well. */
  html?: string;
  /** Where a reply goes. Without it a reply goes to the sending address, which nobody reads. */
  replyTo?: string;
  /** Resend sends an email with the same key and the same contents only once in 24 hours. */
  idempotencyKey?: string;
};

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
    // A second press of Send can reach Resend while the first is still there. Resend answers the
    // second with 409 "concurrent_idempotent_requests" until the first finishes, and says to ask
    // again: the same key then returns the first one's answer, and nothing is sent twice.
    // ponytail: three short waits cover two presses of one button. A queue is the step after that.
    for (let attempt = 1; ; attempt++) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
          ...(email.idempotencyKey ? { "Idempotency-Key": email.idempotencyKey } : {}),
        },
        // A part that was not given is left out of the request.
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: email.to,
          // A subject can hold words a person typed, such as a home's name. It stays on one line.
          subject: email.subject.replace(/[\r\n]+/g, " "),
          text: email.text,
          html: email.html,
          reply_to: email.replyTo,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) return true;
      const reply = (await res.text()).slice(0, 300);
      if (res.status === 409 && reply.includes("concurrent_idempotent_requests") && attempt <= 3) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }
      // Resend's reply says why, for example a sender address it does not accept. It never holds our text.
      console.error(JSON.stringify({ event: "email_failed", status: res.status, reply }));
      return false;
    }
  } catch (error) {
    console.error(JSON.stringify({ event: "email_failed", message: String(error) }));
  }
  return false;
}
