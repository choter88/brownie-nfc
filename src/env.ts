/** Everything the program receives from its environment (spec section 4.5). */
export type Bindings = {
  DB: D1Database;
  TAP_LIMITER: RateLimit;
  ENV: "local" | "demo" | "production";
  TAP_PASS_MINUTES: string;
  /** Optional. When unset, tag links use the address the request came in on. */
  TAG_LINK_BASE?: string;
  TAG_MASTER_V0?: string;
  ADMIN_TOKEN?: string;
};

/** Test keys and the simulator exist only here. Any other value, including a missing or mistyped one, counts as production. */
export function isTestEnv(env: Pick<Bindings, "ENV">): boolean {
  return env.ENV === "local" || env.ENV === "demo";
}

export type AppEnv = { Bindings: Bindings };
