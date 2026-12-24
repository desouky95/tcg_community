import env from '#start/env'
import { isIP } from 'node:net'
import { DateTime } from 'luxon'
import User from '#models/user'
import { CommerceCustomerService } from '#services/commerce_customer_service'

type GeoLookup = typeof import('ip-location-api')
let geo: Promise<GeoLookup> | undefined

/** ISO country of a public IP, or null for private, unknown or disabled lookups. */
export async function countryOfIp(ip: string) {
  if (!env.get('API_GEOIP_ENABLED') || !isIP(ip)) return null
  // Lazy: importing loads its in-memory data (~7 MB), or downloads it first when missing (Docker bakes it in).
  geo ??= import('ip-location-api')
  const result = await (await geo).lookup(ip)
  return result?.country ?? null
}

/** At most once per user per UTC day: record the request IP and its country, and push a changed country to Medusa. */
export async function trackUserGeo(user: User, ip: string) {
  const now = DateTime.utc()
  if (user.geoCheckedAt?.toUTC().hasSame(now, 'day')) return
  const country = await countryOfIp(ip)
  // Private or unknown IP: leave the day unchecked so a later public request records it.
  if (!country) return
  const changed = country !== user.countryCode
  const [updated] = await User.query()
    .where('id', user.id)
    .where((q) => q.whereNull('geo_checked_at').orWhere('geo_checked_at', '<', now.startOf('day').toSQL()))
    .update({ last_ip: ip, country_code: country, geo_checked_at: now.toSQL() })
  // Another request of this user already recorded today.
  if (!updated) return
  user.merge({ lastIp: ip, countryCode: country, geoCheckedAt: now })
  if (changed) await new CommerceCustomerService().syncProfile(user)
}
