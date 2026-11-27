import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";
import { Layout } from "./pages/layout";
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
});

app.get("/", (c) =>
  c.html(
    <Layout title="Home systems demo">
      <h1>Home systems demo</h1>
      <p>Tap a tag or scan its code to open a system.</p>
    </Layout>,
  ),
);

app.route("/", tagRoutes);
app.route("/", simRoutes);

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
  // Deliberate responses, such as the CSRF refusal, keep their own status.
  if (error instanceof HTTPException) return error.getResponse();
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
