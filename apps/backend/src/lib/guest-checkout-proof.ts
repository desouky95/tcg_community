import { createHmac, timingSafeEqual } from "node:crypto";

export const guestCheckoutProofKey = "next_pull_guest_checkout";

export function guestCheckoutProof(cartId: string, customerId: string, email: string) {
  const key = process.env.BACKEND_NEXT_PULL_SERVICE_KEY;
  if (!key) throw new Error("Guest checkout is unavailable");
  return createHmac("sha256", key)
    .update(JSON.stringify([guestCheckoutProofKey, cartId, customerId, email]))
    .digest("hex");
}

export function hasGuestCheckoutProof(
  cartId: string,
  customerId: string,
  email: string,
  proof: unknown,
) {
  if (typeof proof !== "string" || !/^[a-f0-9]{64}$/.test(proof)) return false;
  return timingSafeEqual(
    Buffer.from(proof, "hex"),
    Buffer.from(guestCheckoutProof(cartId, customerId, email), "hex"),
  );
}
