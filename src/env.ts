/**
 * Everything the program receives from its environment (spec section 4.5).
 *
 * Bindings and settings declared in wrangler.jsonc come from the `Env` type that `npm run types`
 * writes to worker-configuration.d.ts, so this file cannot drift from the configuration. Secrets
 * are not declared in wrangler.jsonc, so they are listed here, optional because any may be unset.
 */
export type Bindings = Omit<Env, "ENV" | "TAG_MASTER_V0" | "ADMIN_TOKEN"> & {
  /** A plain string on purpose: any value other than "local" or "demo" counts as production. */
  ENV: string;
  /** Optional. When unset, tag links use the address the request came in on. */
  TAG_LINK_BASE?: string;
  TAG_MASTER_V0?: string;
  ADMIN_TOKEN?: string;
  /** Sends email in demo and production. Not needed locally, where emails are printed instead. */
  RESEND_API_KEY?: string;
};

/** Test keys and the simulator exist only here. Any other value, including a missing or mistyped one, counts as production. */
export function isTestEnv(env: Pick<Bindings, "ENV">): boolean {
  return env.ENV === "local" || env.ENV === "demo";
}

export type AppEnv = {
  Bindings: Bindings;
  /** who is the small print for a signed-in page. signedIn() sets it, and index.tsx writes it into the page. */
  Variables: { who?: string };
};
