import { Hono } from "hono";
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

export default app;
