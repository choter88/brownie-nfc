// Tag link format version 1 (spec section 5.1):
//   NFC:  {base}/1/{UID}?c={CTR}&m={MAC}
//   QR:   {base}/1/{UID}

export type TagLink = { uid: string; counter?: number; mac?: string };

const UID = /^[0-9A-F]{14}$/;
const COUNTER = /^[0-9A-F]{6}$/;
const MAC = /^[0-9A-F]{16}$/;

/** Returns null when the UID is not well formed. A missing or malformed signature makes it a QR link. */
export function parseTagLink(uidParam: string, query: URLSearchParams): TagLink | null {
  const uid = uidParam.toUpperCase();
  if (!UID.test(uid)) return null;

  const c = query.get("c")?.toUpperCase();
  const m = query.get("m")?.toUpperCase();
  if (c && m && COUNTER.test(c) && MAC.test(m)) return { uid, counter: parseInt(c, 16), mac: m };
  return { uid };
}

export function formatTagLink(base: string, uid: string, counter?: number, mac?: string): string {
  const path = `${base.replace(/\/$/, "")}/1/${uid}`;
  if (counter === undefined || mac === undefined) return path;
  return `${path}?c=${counter.toString(16).toUpperCase().padStart(6, "0")}&m=${mac}`;
}
