import { html } from "hono/html";
import type { Child } from "hono/jsx";

/** The product name, chosen by the founder on 2026-11-27. Every page that names the app uses this. */
export const APP_NAME = "Brownie";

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
    <footer class="who"></footer>
  </body>
</html>`;
}

/** A short page for a link or an action that cannot go ahead, with a way on. */
export function Stopped(props: { title: string; children?: Child }) {
  return (
    <Layout title={props.title}>
      <h1>{props.title}</h1>
      {props.children}
      <p>
        <a href="/">Go to the home page</a>
      </p>
    </Layout>
  );
}
