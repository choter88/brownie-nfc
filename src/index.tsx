import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { worksForProvider } from "./access";
import { demoRoutes } from "./demo/controls";
import type { AppEnv } from "./env";
import { APP_NAME, Layout } from "./pages/layout";
import { handoffRoutes } from "./records/handoff";
import { homeRoutes } from "./records/home";
import { photoRoutes } from "./records/photos";
import { providerRoutes } from "./records/provider";
import { requestRoutes } from "./records/request";
import { setupRoutes } from "./records/setup";
import { systemRoutes } from "./records/system";
import { signInLink, signinRoutes } from "./signin/routes";
import { signedIn } from "./signin/session";
import { tagRoutes } from "./tags/routes";
import { simRoutes } from "./tags/simulator";

const app = new Hono<AppEnv>();

// Deployed environments are HTTPS only.
app.use(async (c, next) => {
  const url = new URL(c.req.url);
  if (c.env.ENV !== "local" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.toString(), 301);
  }
  await next();
});

// Spec section 11: only our own scripts and styles, no framing, no referrer, HSTS.
app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      frameAncestors: ["'none'"],
    },
  }),
);

// Requests that change something must come from our own address.
app.use(csrf());

// Every page is personal or short lived, so nothing is cached.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
  // Nothing here belongs in a search engine: pages are personal, and the demo shows sample data.
  c.header("X-Robots-Tag", "noindex");
});

// A page that looked up who is signed in says so in small print (demo spec section 18), such as
// "Tech, Air Concepts". signedIn() leaves the words in the request's "who" variable.
app.use(async (c, next) => {
  await next();
  const who = c.get("who");
  if (!who || !c.res.headers.get("content-type")?.includes("text/html")) return;
  // setInnerContent treats its argument as text, so a shop's name cannot add markup to the page.
  c.res = new HTMLRewriter().on("footer.who", { element: (footer) => void footer.setInnerContent(who) }).transform(c.res);
});

app.get("/", async (c) => {
  // A signed-in person goes to their own page: the office page for a provider's member, their systems for anyone else.
  const me = await signedIn(c);
  if (me) return c.redirect(worksForProvider(me) ? "/provider" : "/home", 302);
  return c.html(
    <Layout title={APP_NAME}>
      <h1>{APP_NAME}</h1>
      <p>Tap a tag or scan its code to open a system.</p>
      <p>
        <a class="button" href={signInLink("/")}>
          Sign in
        </a>
      </p>
    </Layout>,
  );
});

app.route("/", tagRoutes);
app.route("/", simRoutes);
app.route("/", demoRoutes);
app.route("/", signinRoutes);
app.route("/", photoRoutes);
app.route("/", setupRoutes);
app.route("/", systemRoutes);
app.route("/", homeRoutes);
app.route("/", handoffRoutes);
app.route("/", requestRoutes);
app.route("/", providerRoutes);

app.notFound((c) =>
  c.html(
    <Layout title="Page not found">
      <h1>Page not found</h1>
      <p>There is nothing at this address.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    404,
  ),
);

app.onError((error, c) => {
  // A refused cross-site form gets a page in plain words instead of the bare text "Forbidden".
  if (error instanceof HTTPException && error.status === 403) {
    return c.html(
      <Layout title="Not accepted">
        <h1>That was not accepted</h1>
        <p>It did not come from this site. Go back, reload the page and try again.</p>
        <p>
          <a href="/">Go to the home page</a>
        </p>
      </Layout>,
      403,
    );
  }
  // Other deliberate refusals keep their own response. Server errors never pass through.
  if (error instanceof HTTPException && error.status < 500) return error.getResponse();
  console.error(
    JSON.stringify({ event: "unhandled_error", path: new URL(c.req.url).pathname, message: String(error) }),
  );
  return c.html(
    <Layout title="Something went wrong">
      <h1>Something went wrong</h1>
      <p>Sorry, this page did not load. Please try again in a moment.</p>
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>,
    500,
  );
});

export default app;
