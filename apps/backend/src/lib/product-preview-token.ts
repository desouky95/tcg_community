import { createHmac, timingSafeEqual } from "node:crypto";

const ttlSeconds = 15 * 60;

function sign(secret: string, productId: string, expires: number) {
  return createHmac("sha256", secret).update(`product-preview:${productId}:${expires}`).digest("base64url");
}

/** `<productId>.<expires>.<signature>`, valid for 15 minutes. */
export function productPreviewToken(secret: string, productId: string, now = Date.now()) {
  const expires = Math.floor(now / 1000) + ttlSeconds;
  return `${productId}.${expires}.${sign(secret, productId, expires)}`;
}

/** Product ID of a valid, unexpired token; undefined otherwise. */
export function verifyProductPreviewToken(secret: string, token: unknown, now = Date.now()) {
  if (typeof token !== "string") return undefined;
  const [productId, expiresText, signature, extra] = token.split(".");
  const expires = Number(expiresText);
  if (extra !== undefined || !productId || !signature || !Number.isSafeInteger(expires) || expires * 1000 < now) return undefined;
  const expected = Buffer.from(sign(secret, productId, expires));
  const received = Buffer.from(signature);
  return received.length === expected.length && timingSafeEqual(received, expected) ? productId : undefined;
}
