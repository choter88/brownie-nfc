// The signature an NTAG 424 DNA chip adds to its link (spec section 5.3, steps 3 to 7).

import { concatBytes, hexToBytes, timingSafeEqual } from "../bytes";
import { aesCmac } from "./cmac";

const SV2_PREFIX = hexToBytes("3CC300010080");

/** Spec steps 3 and 4: the per-read key the chip signs with. */
export async function sessionKey(slot1Key: Uint8Array, uid: Uint8Array, counter: number): Promise<Uint8Array> {
  if (uid.length !== 7) throw new Error("UID must be 7 bytes");
  if (!Number.isInteger(counter) || counter < 0 || counter > 0xffffff) throw new Error("counter out of range");

  // The link shows the counter most significant byte first. The chip signs it least significant byte first.
  const counterLsbFirst = new Uint8Array([counter & 0xff, (counter >> 8) & 0xff, (counter >> 16) & 0xff]);
  const sv2 = concatBytes(SV2_PREFIX, uid, counterLsbFirst);

  return aesCmac(slot1Key, sv2);
}

export async function expectedMac(slot1Key: Uint8Array, uid: Uint8Array, counter: number): Promise<Uint8Array> {
  const full = await aesCmac(await sessionKey(slot1Key, uid, counter), new Uint8Array(0));

  // The chip keeps every second byte, starting with the second.
  return Uint8Array.from([1, 3, 5, 7, 9, 11, 13, 15], (i) => full[i]);
}

export async function verifyMac(
  slot1Key: Uint8Array,
  uid: Uint8Array,
  counter: number,
  mac: Uint8Array,
): Promise<boolean> {
  return timingSafeEqual(await expectedMac(slot1Key, uid, counter), mac);
}
