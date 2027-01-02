import { createHash } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import { CommerceCustomerService } from '#services/commerce_customer_service'
import { addressValidator } from '#validators/commerce_account'
import { commerceCustomerValidator } from '#validators/commerce_customer'
import {
  guestAvailabilityValidator,
  guestContactValidator,
  orderTrackLookupValidator,
} from '#validators/checkout_guest'
import { guestAccountValidator, guestMobileValidator } from '#validators/user'
import {
  accountConflicts,
  createGuestAccount,
  guestOrder,
  linkCheckoutGuest,
  moveGuestOrder,
  trackOrder,
} from '#services/checkout_guest_service'
import { errorBody, sessionFingerprint } from '#services/identity_service'
import { requestSignupEmail } from '#services/signup_email_service'
import User, { egyptMobileDigits } from '#models/user'
import { errors as vineErrors } from '@vinejs/vine'
import limiter from '@adonisjs/limiter/services/main'
import { errors as limiterErrors } from '@adonisjs/limiter'

const CLAIM_COOKIE = 'next_pull_order_claim'
const CLAIM_COOKIE_OPTIONS = { maxAge: '1d', httpOnly: true, sameSite: 'lax' as const }

export default class CommerceController {
  async customer({ auth, request, response }: HttpContext) {
    const { cart_id: cartId } = await request.validateUsing(commerceCustomerValidator)
    const result = await new CommerceCustomerService().resolveForUser(auth.getUserOrFail(), cartId)
    return response.status(result.available ? 200 : 503).json({ data: result })
  }
  async guestContact({ auth, request, response }: HttpContext) {
    const { create_account: createAccount, phone, ...contact } = await request.validateUsing(guestContactValidator)
    if (auth.user) return response.conflict({ error: 'Continue checkout with your account.' })
    if (createAccount) {
      const details = await accountConflicts(contact.email, phone)
      if (details.length) return response.status(422).json(errorBody('validation_error', 'Request validation failed', details))
    }
    try {
      if (!(await linkCheckoutGuest(contact)))
        return response.conflict({ error: 'This cart is unavailable for guest checkout.' })
    } catch {
      return response.status(503).json({ error: 'We couldn’t save your contact details. Try again shortly.' })
    }
    // Lets this browser, and only it, turn the order placed from this cart into an account.
    response.encryptedCookie(CLAIM_COOKIE, { email: contact.email, cart_id: contact.cart_id }, CLAIM_COOKIE_OPTIONS)
    return response.json({ data: { linked: true } })
  }

  /** Live Contact check while the guest has Create an account ticked; read-only. */
  async guestAvailability({ auth, request, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    if (auth.user) return response.json({ data: { conflicts: [] } })
    const { email, phone } = await request.validateUsing(guestAvailabilityValidator, { data: request.qs() })
    return response.json({ data: { conflicts: await accountConflicts(email, phone) } })
  }

  // fallow-ignore-next-line complexity -- checkout friction flow (docs/tasks/002-checkout-friction.md); split later.
  async guestAccount({ auth, request, response, session }: HttpContext) {
    if (auth.user) return response.conflict({ error: 'You are already signed in.' })
    const claim = request.encryptedCookie(CLAIM_COOKIE) as
      | { email?: unknown; cart_id?: unknown; user_id?: unknown }
      | undefined
    if (typeof claim?.email !== 'string' || typeof claim.cart_id !== 'string')
      return response.conflict({ error: 'This order can no longer be linked to a new account.' })
    const contact = { email: claim.email, cart_id: claim.cart_id }

    try {
      let user: User | null = null
      if (typeof claim.user_id === 'number') {
        // Retry after the account was created but the order move failed.
        user = await User.find(claim.user_id)
        if (user?.email !== contact.email) user = null
      }
      if (!user) {
        const order = await guestOrder(contact)
        if (!order)
          return response.conflict({ error: 'This order can no longer be linked to a new account.' })
        if (await User.findBy('email', contact.email))
          return response.conflict({
            code: 'email_in_use',
            error: 'An account already uses this email. Sign in to see your account.',
          })
        const data = await guestAccountValidator.validate(request.only(['password', 'passwordConfirmation']))
        // An invalid or already-used order phone never blocks the account; it is added later in Profile.
        const [, phone] = await guestMobileValidator.tryValidate({ mobile: order.phone.replace(/[\s()-]/g, '') })
        user = await createGuestAccount(contact.email, order, { ...data, mobile: phone?.mobile ?? null })
        await requestSignupEmail(user.id).catch(() => false)
        response.encryptedCookie(CLAIM_COOKIE, { ...contact, user_id: user.id }, CLAIM_COOKIE_OPTIONS)
      }

      const link = await new CommerceCustomerService().resolveForUser(user)
      if (!link.customerId) throw new Error('Customer link unavailable')
      await moveGuestOrder(contact, link.customerId)
      await auth.use('web').login(user)
      session.put('auth_password_fingerprint', sessionFingerprint(user.password))
      response.clearCookie(CLAIM_COOKIE)
      return response.status(201).json({ data: { created: true } })
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) throw error
      const candidate = error as { code?: string; constraint?: string }
      if (candidate.code === '23505' && candidate.constraint === 'users_email_unique')
        return response.conflict({
          code: 'email_in_use',
          error: 'An account already uses this email. Sign in to see your account.',
        })
      return response.status(503).json({ error: 'We couldn’t finish creating your account. Try again shortly.' })
    }
  }

  /** Public order lookup: the order number plus its email or phone returns a signed view token. */
  async trackLookup({ request, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    const { order_number: orderNumber, contact } = await request.validateUsing(orderTrackLookupValidator)
    const email = contact.includes('@') ? contact.toLowerCase() : undefined
    const phoneDigits = email ? undefined : egyptMobileDigits(contact)
    const notFound = { error: 'We couldn’t find an order with these details.' }
    if (!email && !phoneDigits) return response.notFound(notFound)
    // Only wrong guesses count, and a match clears them, so others can't use up a customer's tries.
    const misses = limiter.use({ requests: 20, duration: '1 hour', blockDuration: '15 mins' })
    // Medusa reads 01024 as 1024, so both must share one count.
    const key = `track_order:${orderNumber.replace(/^#/, '').replace(/^0+(?=\d+$)/, '')}`
    // Stops trying many order numbers against one known contact. Hashed: no contact details in rate_limits.
    const contactMisses = limiter.use({ requests: 10, duration: '1 day' })
    const contactKey = `track_contact:${createHash('sha256').update(email ?? phoneDigits!).digest('hex')}`
    // Taken before the lookup so parallel guesses can't slip past.
    await contactMisses.consume(contactKey)
    try {
      const [throttled, result] = await misses.penalize(key, async () => {
        const found = await trackOrder({
          operation: 'lookup',
          order_number: orderNumber,
          ...(email ? { email } : { phone_digits: phoneDigits }),
        }).catch(() => 'unavailable' as const)
        if (!found) throw new Error('Order not found')
        return found
      })
      // Not a wrong guess: give back this try only, so a match never clears earlier misses.
      await contactMisses.decrement(contactKey)
      if (throttled) throw throttled
      return result === 'unavailable'
        ? response.status(503).json({ error: 'Order tracking is unavailable. Try again shortly.' })
        : response.json({ data: result })
    } catch (error) {
      if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) throw error
      return response.notFound(notFound)
    }
  }

  async trackView({ params, request, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    try {
      const result = await trackOrder({ operation: 'view', order_id: params.orderId, token: String(request.qs().t ?? '') })
      return result ? response.json(result) : response.notFound({ error: 'Order not found' })
    } catch {
      return response.status(503).json({ error: 'Order tracking is unavailable. Try again shortly.' })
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
