import env from '#start/env'
import { defineConfig } from '@adonisjs/core/http'
import { BlockList } from 'node:net'

// Proxies on loopback or private networks (nginx, Next, Docker) may set X-Forwarded-For.
const internal = new BlockList()
internal.addSubnet('127.0.0.0', 8)
internal.addSubnet('10.0.0.0', 8)
internal.addSubnet('172.16.0.0', 12)
internal.addSubnet('192.168.0.0', 16)
internal.addAddress('::1', 'ipv6')
internal.addSubnet('fc00::', 7, 'ipv6')

/**
 * The app key is used for encrypting cookies, generating signed URLs,
 * and by the "encryption" module.
 *
 * The encryption module will fail to decrypt data if the key is lost or
 * changed. Therefore it is recommended to keep the app key secure.
 */
export const appKey = env.get('API_APP_KEY')

/**
 * The app URL can be used in various places where you want to create absolute
 * URLs to your application. For example, when sending emails, images should
 * use absolute URLs.
 */
export const appUrl = env.get('API_APP_URL')

/**
 * The configuration settings used by the HTTP server
 */
export const http = defineConfig({
  /**
   * Generate a unique request id for each incoming request.
   * Useful to correlate logs and debug a request flow.
   */
  generateRequestId: true,

  /**
   * Allow HTTP method spoofing via the "_method" form/query parameter.
   * This lets HTML forms target PUT/PATCH/DELETE routes while still
   * submitting with POST.
   */
  allowMethodSpoofing: false,

  /** Read the client IP from X-Forwarded-For only when the hop is internal. */
  trustProxy: (address: string) =>
    internal.check(address.replace(/^::ffff:/, ''), address.includes('.') ? 'ipv4' : 'ipv6'),

  /**
   * Enabling async local storage will let you access HTTP context
   * from anywhere inside your application.
   */
  useAsyncLocalStorage: true,

  cookie: {
    domain: '',
    path: '/',

    maxAge: '2h',
    httpOnly: true,
    // secure: app.inProduction,
    secure: process.env.NODE_ENV === 'production' && process.env.API_HTTPS === 'true',
    sameSite: 'lax',
  },
})
