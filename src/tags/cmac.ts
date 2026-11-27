// AES-CMAC as defined in RFC 4493, built on the platform's AES-CBC.

const BLOCK = 16;

/** AES-CBC with a zero IV over whole blocks. The platform appends a padding block, which is dropped. */
async function cbcEncrypt(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
  const out = await crypto.subtle.encrypt({ name: "AES-CBC", iv: new Uint8Array(BLOCK) }, key, data);
  return new Uint8Array(out).subarray(0, data.length);
}

/** Doubling in GF(2^128), used to make the two subkeys. */
function double(block: Uint8Array): Uint8Array {
  const out = new Uint8Array(BLOCK);
  let carry = 0;
  for (let i = BLOCK - 1; i >= 0; i--) {
    out[i] = ((block[i] << 1) & 0xff) | carry;
    carry = block[i] >> 7;
  }
  if (block[0] & 0x80) out[BLOCK - 1] ^= 0x87;
  return out;
}

export async function aesCmac(keyBytes: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  if (keyBytes.length !== BLOCK) throw new Error("AES-CMAC key must be 16 bytes");
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-CBC" }, false, ["encrypt"]);

  const k1 = double(await cbcEncrypt(key, new Uint8Array(BLOCK)));
  const k2 = double(k1);

  const blocks = Math.max(1, Math.ceil(message.length / BLOCK));
  const complete = message.length > 0 && message.length % BLOCK === 0;
  const padded = new Uint8Array(blocks * BLOCK);
  padded.set(message);
  if (!complete) padded[message.length] = 0x80;

  const last = (blocks - 1) * BLOCK;
  const subkey = complete ? k1 : k2;
  for (let i = 0; i < BLOCK; i++) padded[last + i] ^= subkey[i];

  // CBC-MAC with a zero IV is CBC encryption. The MAC is the last ciphertext block.
  const cipher = await cbcEncrypt(key, padded);
  return cipher.slice(last, last + BLOCK);
}
