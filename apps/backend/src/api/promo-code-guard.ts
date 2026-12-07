import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ICacheService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { isStorefrontServer } from "./checkout-authorization"

const WINDOW_SECONDS = 15 * 60
const MAX_ATTEMPTS = 10

/** Promo codes are applied only through the storefront server, which forwards the shopper's IP. */
export function requireStorefront(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  if (!isStorefrontServer(req)) return res.status(401).json({ message: "Checkout authorization required." })
  next()
}

// Uses Medusa's cache module: Redis when REDIS_URL is set, otherwise per-process memory.
// shortcut: get-then-set is not atomic, so parallel bursts can slip a few extra attempts; use Redis INCR if that matters.
export async function limitPromoAttempts(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const cache = req.scope.resolve<ICacheService>(Modules.CACHE)
  const ip = String(req.headers["x-next-pull-client-ip"] || req.ip || "unknown")
  const keys = [`promo-code:ip:${ip}`, `promo-code:cart:${req.params.id}`]
  const counts = await Promise.all(keys.map(async (key) => {
    const count = ((await cache.get<number>(key)) ?? 0) + 1
    await cache.set(key, count, WINDOW_SECONDS)
    return count
  }))
  if (counts.some((count) => count > MAX_ATTEMPTS)) {
    res.setHeader("Retry-After", String(WINDOW_SECONDS))
    return res.status(429).json({ result: "rate_limited" })
  }
  next()
}

/** Blocks the core ways to attach codes so the limit and one-code rule can't be bypassed. */
export function rejectPromoCodes(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const body = req.body as { promo_codes?: unknown } | undefined
  if (req.path.endsWith("/promotions") || body?.promo_codes !== undefined)
    return res.status(400).json({ message: "Promo codes can only be applied at checkout." })
  next()
}
