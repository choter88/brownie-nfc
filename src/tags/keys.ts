// Per-tag keys (spec sections 5.5 and 5.6).

import { concatBytes, hexToBytes } from "../bytes";
import { isTestEnv, type Bindings } from "../env";

const LABEL = new TextEncoder().encode("tagkey");

/**
 * Key derivation version 1:
 *   message = "tagkey" || 0x00 || keyVersion || UID (7 bytes) || slot
 *   key     = first 16 bytes of HMAC-SHA256(master, message)
 */
export async function tagKeyFromMaster(
  master: Uint8Array,
  keyVersion: number,
  uid: Uint8Array,
  slot: number,
): Promise<Uint8Array> {
  if (master.length !== 32) throw new Error("master must be 32 bytes");
  if (uid.length !== 7) throw new Error("UID must be 7 bytes");
  if (!Number.isInteger(slot) || slot < 0 || slot > 4) throw new Error("slot must be 0 to 4");
  if (!Number.isInteger(keyVersion) || keyVersion < 0 || keyVersion > 255) {
    throw new Error("key version must be 0 to 255");
  }

  const message = concatBytes(LABEL, new Uint8Array([0x00, keyVersion]), uid, new Uint8Array([slot]));
  const key = await crypto.subtle.importKey("raw", master, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, message)).slice(0, 16);
}

/**
 * The one place that knows where each master lives. It returns a promise so that a call to a
 * managed key service can replace the local computation for later key versions.
 */
export async function deriveTagKey(
  env: Pick<Bindings, "ENV" | "TAG_MASTER_V0">,
  keyVersion: number,
  uid: Uint8Array,
  slot: number,
): Promise<Uint8Array> {
  if (keyVersion === 0) {
    if (!isTestEnv(env)) throw new Error("key version 0 is refused in production or an unknown ENV");
    const master = env.TAG_MASTER_V0?.trim();
    if (!master) throw new Error("TAG_MASTER_V0 is not set");
    return tagKeyFromMaster(hexToBytes(master), 0, uid, slot);
  }
  throw new Error(`unknown key version ${keyVersion}`);
}
