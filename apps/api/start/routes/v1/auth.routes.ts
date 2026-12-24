import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { trackLookupByIp, trackView } from '#start/limiter'

export default () => {
  router
    .group(() => {
      router.get('csrf', [() => import('#controllers/auth_controller'), 'csrf'])
      router
        .post('request-otp', [
          () => import('#controllers/auth_controller'),
          'mobileVerificationDisabled',
        ])
        .as('auth.request_otp')
      router.get('me', [() => import('#controllers/auth_controller'), 'me'])
      router
        .group(() => {
          router
            .post('customer', [() => import('#controllers/commerce_controller'), 'customer'])
            .use(middleware.auth())
          router.post('guest/contact', [
            () => import('#controllers/commerce_controller'),
            'guestContact',
          ])
          router.post('guest/account', [
            () => import('#controllers/commerce_controller'),
            'guestAccount',
          ])
          router.get('guest/availability', [
            () => import('#controllers/commerce_controller'),
            'guestAvailability',
          ])
          router
            .post('track', [() => import('#controllers/commerce_controller'), 'trackLookup'])
            .use(trackLookupByIp)
          router
            .get('track/:orderId', [() => import('#controllers/commerce_controller'), 'trackView'])
            .use(trackView)
        })
        .prefix('commerce')
      router.get('username-availability', [
        () => import('#controllers/auth_controller'),
        'usernameAvailability',
      ])
      router.post('signup', [() => import('#controllers/auth_controller'), 'signup'])
      router
        .group(() => {
          router.post('resend', [() => import('#controllers/auth_controller'), 'resendSignupEmail'])
          router.post('confirm', [
            () => import('#controllers/auth_controller'),
            'verifySignupEmail',
          ])
        })
        .prefix('email-verification')
      router
        .post('password-reset/request', [
          () => import('#controllers/auth_controller'),
          'requestPasswordReset',
        ])
        .as('auth.password_reset_request')
      router
        .post('password-reset/confirm', [
          () => import('#controllers/auth_controller'),
          'confirmPasswordReset',
        ])
        .as('auth.password_reset_confirm')
      router
        .post('verify-otp', [
          () => import('#controllers/auth_controller'),
          'mobileVerificationDisabled',
        ])
        .as('auth.verify_otp')
      router.post('login', [() => import('#controllers/auth_controller'), 'login'])
      router
        .group(() => {
          router.get('nonce', [
            () => import('#controllers/facebook_auth_controller'),
            'googleNonce',
          ])
          router.post('token', [
            () => import('#controllers/facebook_auth_controller'),
            'googleToken',
          ])
        })
        .prefix('oauth/google')
      router
        .group(() => {
          router
            .post('signup', [
              () => import('#controllers/auth_controller'),
              'mobileVerificationDisabled',
            ])
            .as('auth.oauth_signup')
          router
            .post('verify', [
              () => import('#controllers/auth_controller'),
              'mobileVerificationDisabled',
            ])
            .as('auth.oauth_verify')
          router.get('pending', [() => import('#controllers/facebook_auth_controller'), 'pending'])
          router
            .post('link', [() => import('#controllers/facebook_auth_controller'), 'link'])
            .use(middleware.auth())
        })
        .prefix('oauth/:provider')
      //! otp-login not needed as login redirects to verify-otp
      router
        .post('otp-login', [
          () => import('#controllers/auth_controller'),
          'mobileVerificationDisabled',
        ])
        .as('auth.otp_login')
      //? Not tested manually
      router.post('deactivated-privacy-deletion', [
        () => import('#controllers/identity_controller'),
        'deleteDeactivatedAccount',
      ])
      router
        .post('password-recovery', [
          () => import('#controllers/auth_controller'),
          'mobileVerificationDisabled',
        ])
        .as('auth.password_recovery')
      router
        .post('logout', [() => import('#controllers/auth_controller'), 'logout'])
        .use(middleware.auth())
    })
    .prefix('auth')
}
