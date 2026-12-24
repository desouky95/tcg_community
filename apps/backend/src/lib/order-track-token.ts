import { createHmac, timingSafeEqual } from "node:crypto";

/** Read-only access token for one order's tracking view. Its own secret, so rotating the service key keeps links working; rotating this one revokes them all. */
export function orderTrackToken(orderId: string) {
  const key = process.env.BACKEND_ORDER_TRACK_SECRET;
  if (!key) throw new Error("Order tracking is unavailable");
  return createHmac("sha256", key).update(JSON.stringify(["next_pull_order_track", orderId])).digest("hex");
}

export function hasOrderTrackToken(orderId: string, token: unknown) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(orderTrackToken(orderId), "hex"));
}
