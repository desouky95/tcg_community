import limiter from '@adonisjs/limiter/services/main'

// Per-IP cap on order tracking guesses; the per-order and per-contact caps count misses only, in CommerceController.
export const trackLookupByIp = limiter.define('track_lookup_ip', () =>
  limiter.allowRequests(5).every('15 minutes')
)
export const trackView = limiter.define('track_view', () =>
  limiter.allowRequests(60).every('1 minute')
)

// Behind Cloudflare one IP can stand for many shoppers, so these only stop floods.
export const oauthBrowser = limiter.define('oauth_browser', () =>
  limiter.allowRequests(300).every('1 minute')
)
// Every Collector Disk sign-in comes from its server's few addresses.
export const oauthServer = limiter.define('oauth_server', () =>
  limiter.allowRequests(600).every('1 minute')
)
