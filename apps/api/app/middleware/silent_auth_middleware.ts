import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { trackUserGeo } from '#services/user_geo_service'

/**
 * Silent auth middleware can be used as a global middleware to silent check
 * if the user is logged-in or not.
 *
 * The request continues as usual, even when the user is not logged-in.
 */
export default class SilentAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    // The web app signs in with the session guard, not the default token guard; try both.
    await ctx.auth.authenticateUsing(['web', 'api']).catch(() => undefined)
    // Fire-and-forget: never delays or fails the request.
    if (ctx.auth.user) trackUserGeo(ctx.auth.user, ctx.request.ip()).catch(() => undefined)

    return next()
  }
}
