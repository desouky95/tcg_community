import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { timingSafeEqual } from 'node:crypto'

/** Calls from Medusa, signed with the key both services share. */
export default class MedusaServiceMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const expected = env.get('API_MEDUSA_SERVICE_KEY')?.release()
    if (!expected) return response.serviceUnavailable({ error: 'Medusa service key is not configured' })
    const a = Buffer.from(request.header('x-next-pull-service-key') ?? '')
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return response.unauthorized({ error: 'Invalid service credentials' })
    }
    return next()
  }
}
