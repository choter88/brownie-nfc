// Sign-in pages (spec section 8.1). A code is emailed and typed into the same page. Emailed links
// are not used, because on iPhone they open in a different browser from the one that asked.

import { Hono } from "hono";
import type { AppEnv } from "../env";
import { sendEmail } from "../email";
import { Layout } from "../pages/layout";
import { checkLoginCode, createLoginCode, deleteLoginCode, normalizeEmail } from "./codes";
import { endSession, findOrCreatePerson, signedIn, startSession } from "./session";

export const signinRoutes = new Hono<AppEnv>();

/** A path on this site, or "/". Stops a crafted link from sending someone elsewhere after sign-in. */
export function safeNext(raw: unknown): string {
  return typeof raw === "string" && raw.length <= 300 && /^\/(?![/\\])[^\x00-\x20\x7f]*$/.test(raw) ? raw : "/";
}

export const signInLink = (next: string) => `/signin?next=${encodeURIComponent(next)}`;

function EmailForm(props: { next: string; email?: string; message?: string }) {
  return (
    <Layout title="Sign in">
      <h1>Sign in</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <p>Enter your email address. We will send you a 6-digit code.</p>
      <form method="post" action="/signin">
        <input type="hidden" name="next" value={props.next} />
        <p>
          <label>
            Email address
            <input type="email" name="email" value={props.email ?? ""} autocomplete="email" required />
          </label>
        </p>
        <button type="submit">Send code</button>
      </form>
    </Layout>
  );
}

function CodeForm(props: { next: string; email: string; message?: string }) {
  return (
    <Layout title="Enter your code">
      <h1>Enter your code</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <p>Check your email for the newest 6-digit code sent to {props.email}. Each code works for 10 minutes.</p>
      <form method="post" action="/signin/code">
        <input type="hidden" name="next" value={props.next} />
        <input type="hidden" name="email" value={props.email} />
        <p>
          <label>
            Code
            <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength={7} required />
          </label>
        </p>
        <button type="submit">Sign in</button>
      </form>
      <form method="post" action="/signin">
        <input type="hidden" name="next" value={props.next} />
        <input type="hidden" name="email" value={props.email} />
        <p>
          No code after a minute? <button type="submit">Send a new code</button>
        </p>
      </form>
      <p>
        <a href={signInLink(props.next)}>Use a different email address</a>
      </p>
    </Layout>
  );
}

function NameForm(props: { next: string; message?: string }) {
  return (
    <Layout title="Your name">
      <h1>What is your name?</h1>
      {props.message ? <p class="warn">{props.message}</p> : null}
      <form method="post" action="/signin/name">
        <input type="hidden" name="next" value={props.next} />
        <p>
          <label>
            Your name
            <input name="name" autocomplete="name" maxlength={80} required />
          </label>
        </p>
        <button type="submit">Continue</button>
      </form>
    </Layout>
  );
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

signinRoutes.get("/signin", async (c) => {
  const next = safeNext(c.req.query("next"));
  const me = await signedIn(c);
  if (!me) return c.html(<EmailForm next={next} />);
  return c.html(
    <Layout title="Signed in">
      <h1>You are signed in</h1>
      <p>Signed in as {me.email}.</p>
      <p>
        <a class="button" href={next}>
          Continue
        </a>
      </p>
      <form method="post" action="/signout">
        <input type="hidden" name="next" value={next} />
        <button type="submit">Sign out</button>
      </form>
    </Layout>,
  );
});

signinRoutes.post("/signin", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const typed = text(body.email);

  // Spec section 11: at most 5 code requests a minute from one address.
  const address = c.req.header("cf-connecting-ip") ?? "unknown";
  if (!(await c.env.SIGNIN_LIMITER.limit({ key: address })).success) {
    return c.html(
      <EmailForm next={next} email={typed} message="Too many codes were asked for from this connection. Wait a minute, then try again." />,
      429,
    );
  }

  const email = normalizeEmail(typed);
  if (!email) {
    return c.html(<EmailForm next={next} email={typed} message="Enter a full email address, like name@example.com." />, 400);
  }

  const made = await createLoginCode(c.env.DB, email);
  if (!made) {
    // The code form, not the email form, so whoever holds the newest code can still use it. Otherwise
    // a stranger could ask for three codes and keep the owner of the address out for 15 minutes.
    return c.html(
      <CodeForm
        next={next}
        email={email}
        message="Three codes were sent to this address in the last 15 minutes. Enter the newest one, or wait and ask again."
      />,
      429,
    );
  }

  const sent = await sendEmail(c.env, {
    to: email,
    subject: `${made.code} is your sign-in code`,
    text: `Your sign-in code is ${made.code}.\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.`,
  });
  if (!sent) {
    // The code is never shown on screen instead (spec section 12).
    await deleteLoginCode(c.env.DB, made.id);
    return c.html(
      <EmailForm next={next} email={email} message="The email with your code could not be sent. Try again in a moment." />,
      502,
    );
  }
  return c.html(<CodeForm next={next} email={email} />);
});

signinRoutes.post("/signin/code", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const email = normalizeEmail(text(body.email));
  if (!email) return c.html(<EmailForm next={next} />, 400);

  const result = await checkLoginCode(c.env.DB, email, text(body.code));
  if (result === "wrong") {
    return c.html(<CodeForm next={next} email={email} message="That code is not right. Check the newest email and try again." />, 400);
  }
  if (result === "dead") {
    return c.html(
      <EmailForm next={next} email={email} message="That code has expired or was tried too many times. Ask for a new one." />,
      400,
    );
  }

  const person = await findOrCreatePerson(c.env.DB, email);
  await startSession(c, person.id);
  return c.redirect(person.name ? next : `/signin/name?next=${encodeURIComponent(next)}`, 303);
});

signinRoutes.get("/signin/name", async (c) => {
  const next = safeNext(c.req.query("next"));
  if (!(await signedIn(c))) return c.redirect(signInLink(next), 302);
  return c.html(<NameForm next={next} />);
});

signinRoutes.post("/signin/name", async (c) => {
  const body = await c.req.parseBody();
  const next = safeNext(body.next);
  const me = await signedIn(c);
  if (!me) return c.redirect(signInLink(next), 303);

  const name = text(body.name).trim();
  if (!name || name.length > 80) return c.html(<NameForm next={next} message="Enter your name, up to 80 letters." />, 400);
  await c.env.DB.prepare("UPDATE people SET name = ? WHERE id = ?").bind(name, me.personId).run();
  return c.redirect(next, 303);
});

signinRoutes.post("/signout", async (c) => {
  const next = safeNext((await c.req.parseBody()).next);
  await endSession(c);
  // Signing out from a page leads to sign-in for that same page, so a wrong address is one step to put right.
  return c.redirect(next === "/" ? "/" : signInLink(next), 303);
});
