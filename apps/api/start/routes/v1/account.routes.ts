import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

export default () => {
  router
    .group(() => {
      router.get('/collections', [() => import('#controllers/collection_progress_controller'), 'dashboard'])
      router
        .group(() => {
          router.get('/orders', [() => import('#controllers/commerce_controller'), 'orders'])
          router.get('/orders/:id', [() => import('#controllers/commerce_controller'), 'order'])
          router.get('/addresses', [() => import('#controllers/commerce_controller'), 'addresses'])
          router.get('/token', [() => import('#controllers/commerce_controller'), 'token'])
          router.post('/addresses', [() => import('#controllers/commerce_controller'), 'createAddress'])
          router.put('/addresses/:id', [() => import('#controllers/commerce_controller'), 'updateAddress'])
          router.delete('/addresses/:id', [() => import('#controllers/commerce_controller'), 'deleteAddress'])
        })
        .prefix('commerce')
      router.get('/profile', [() => import('#controllers/profile_controller'), 'show']).as('account.profile.show')
      router.put('/profile', [() => import('#controllers/profile_controller'), 'update'])
      router.get('/preferences', [() => import('#controllers/identity_controller'), 'getPreferences'])
      router.put('/preferences', [() => import('#controllers/identity_controller'), 'preferences'])
      router.post('/deactivate', [() => import('#controllers/identity_controller'), 'deactivate'])
      router.post('/privacy-exports', [
        () => import('#controllers/identity_controller'),
        'exportPersonalData',
      ])
      router.get('/privacy-exports', [() => import('#controllers/identity_controller'), 'listPersonalExports'])
      router.get('/privacy-exports/:id', [() => import('#controllers/identity_controller'), 'getPersonalExport'])
      router.get('/privacy-exports/:id/download', [() => import('#controllers/identity_controller'), 'downloadPersonalExport'])
      router.post('/privacy-deletions', [
        () => import('#controllers/identity_controller'),
        'deletePersonalData',
      ])
    })
    .prefix('account')
    .use(middleware.auth())
}
