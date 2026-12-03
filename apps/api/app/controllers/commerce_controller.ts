import type { HttpContext } from '@adonisjs/core/http'
import { CommerceCustomerService } from '#services/commerce_customer_service'
import { addressValidator } from '#validators/commerce_account'
import { commerceCustomerValidator } from '#validators/commerce_customer'
import { requestCheckoutCodeValidator, verifyCheckoutCodeValidator } from '#validators/checkout_guest'
import { sendCheckoutCode, verifyCheckoutCode } from '#services/checkout_guest_service'
import { OtpCooldownError } from '#services/identity_service'

export default class CommerceController {
  async customer({ auth, request, response }: HttpContext) {
    const { cart_id: cartId } = await request.validateUsing(commerceCustomerValidator)
    const result = await new CommerceCustomerService().resolveForUser(auth.getUserOrFail(), cartId)
    return response.status(result.available ? 200 : 503).json({ data: result })
  }
  async requestGuestCode({ auth, request, response }: HttpContext) {
    const contact = await request.validateUsing(requestCheckoutCodeValidator)
    if (auth.user) return response.conflict({ error: 'Continue checkout with your account.' })
    try {
      if (!(await sendCheckoutCode(contact)))
        return response.conflict({ error: 'This cart is unavailable for guest checkout.' })
      return response.json({ data: { sent: true } })
    } catch (error) {
      if (error instanceof OtpCooldownError) {
        response.header('Retry-After', String(error.retryAfterSeconds))
        return response.status(429).json({ error: error.message })
      }
      
      return response.status(503).json({ error: 'We couldn’t send your code. Try again shortly.' })
    }
  }

  async verifyGuestCode({ auth, request, response }: HttpContext) {
    const contact = await request.validateUsing(verifyCheckoutCodeValidator)
    if (auth.user) return response.conflict({ error: 'Continue checkout with your account.' })
    try {
      if (!(await verifyCheckoutCode(contact)))
        return response.status(422).json({ error: 'This code is invalid or expired. Check it or request a new one.' })
      return response.json({ data: { verified: true } })
    } catch {
      return response.status(503).json({ error: 'We couldn’t link your cart. Try again shortly.' })
    }
  }

  private async send(ctx: HttpContext, payload: Record<string, unknown>) {
    ctx.response.header('Cache-Control', 'no-store')
    const result = await new CommerceCustomerService().account(ctx.auth.getUserOrFail(), payload)
    return ctx.response.status(result.status).json(result.body)
  }
  async orders(ctx: HttpContext) {
    const offset = Number(ctx.request.input('offset', 0))
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000)
      return ctx.response.badRequest({ error: 'Invalid offset' })
    return this.send(ctx, { operation: 'orders', offset })
  }
  async order(ctx: HttpContext) {
    return this.send(ctx, { operation: 'order', id: ctx.params.id })
  }
  /** Short-lived Medusa customer token for the storefront server's customer-scoped calls. */
  async token(ctx: HttpContext) {
    return this.send(ctx, { operation: 'token' })
  }
  async addresses(ctx: HttpContext) {
    return this.send(ctx, { operation: 'addresses' })
  }
  async createAddress(ctx: HttpContext) {
    return this.send(ctx, {
      operation: 'create_address',
      address: await ctx.request.validateUsing(addressValidator),
    })
  }
  async updateAddress(ctx: HttpContext) {
    return this.send(ctx, {
      operation: 'update_address',
      id: ctx.params.id,
      address: await ctx.request.validateUsing(addressValidator),
    })
  }
  async deleteAddress(ctx: HttpContext) {
    return this.send(ctx, { operation: 'delete_address', id: ctx.params.id })
  }
}
