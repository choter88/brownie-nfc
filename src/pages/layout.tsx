import { html } from "hono/html";
import type { Child } from "hono/jsx";

/** The product name is not chosen yet (spec, header). Every page that names the app uses this. */
export const APP_NAME = "Home systems demo";

/** The HTML shell every page uses. */
export function Layout(props: { title: string; children?: Child }) {
  return html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${props.title}</title>
    <link rel="stylesheet" href="/app.css" />
  </head>
  <body>
    <main>${props.children}</main>
  </body>
</html>`;
}
