import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, PromotionActions } from "@medusajs/framework/utils"
import { updateCartPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { getCartPaymentOptions } from "../../../../../lib/cart-payment-providers"
import type { PostPromoCode } from "./validators"

type CartPromotion = { code?: string | null; is_automatic?: boolean | null } | null

async function enteredCodes(req: MedusaRequest) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "cart", fields: ["id", "completed_at", "promotions.code", "promotions.is_automatic"], filters: { id: req.params.id } })
  const cart = data[0]
  if (!cart) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Cart not found")
  if (cart.completed_at) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Cart is already completed")
  return ((cart.promotions ?? []) as CartPromotion[]).filter((p) => p?.code && !p.is_automatic).map((p) => p!.code!)
}

// REPLACE keeps the cart to at most one entered code; automatic promotions are recomputed by Medusa.
const replaceCodes = (req: MedusaRequest, codes: string[]) =>
  updateCartPromotionsWorkflow(req.scope).run({
    input: { cart_id: req.params.id, promo_codes: codes, action: PromotionActions.REPLACE, force_refresh_payment_collection: true },
  })

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&")

/** Applies one promo code, matched case-insensitively. A code that exists but doesn't apply leaves the previous code in place. */
export async function POST(req: MedusaRequest<PostPromoCode>, res: MedusaResponse) {
  const code = req.validatedBody.code
  const previous = await enteredCodes(req)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: matches } = await query.graph({ entity: "promotion", fields: ["code"], filters: { code: { $ilike: escapeLike(code) } } as any })
  const match = (matches.find((p) => p.code === code) ?? matches[0])?.code
  if (!match) return res.status(400).json({ result: "invalid" })

  const paymentBefore = (await getCartPaymentOptions(req.params.id, req.scope)).payment_providers.length
  await replaceCodes(req, [match])
  // A code whose payment limit leaves no method for this cart (delivery rule, product blocks) doesn't apply.
  if ((await enteredCodes(req)).includes(match) &&
    (!paymentBefore || (await getCartPaymentOptions(req.params.id, req.scope)).payment_providers.length))
    return res.json({ result: "applied", code: match })
  await replaceCodes(req, previous)
  res.status(422).json({ result: "not_applicable" })
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  await enteredCodes(req)
  await replaceCodes(req, [])
  res.json({ result: "removed" })
}
