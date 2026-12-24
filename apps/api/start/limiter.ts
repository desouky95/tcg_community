import limiter from '@adonisjs/limiter/services/main'

// Per-IP cap on order tracking guesses; the per-order cap counts misses only, in CommerceController.
export const trackLookupByIp = limiter.define('track_lookup_ip', () =>
  limiter.allowRequests(5).every('15 minutes')
)
export const trackView = limiter.define('track_view', () =>
  limiter.allowRequests(60).every('1 minute')
)
