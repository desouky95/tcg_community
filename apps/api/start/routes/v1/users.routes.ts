import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
export default () => {
  router
    .group(() => {
      router.get('/:userId/collections/:checklistId', [() => import('#controllers/collection_progress_controller'), 'publicView'])
      router.get('/:id/reviews', [() => import('#controllers/reviews_controller'), 'index'])
      router
        .post('/:targetUserId/reviews', [() => import('#controllers/reviews_controller'), 'store'])
        .use(middleware.auth())
      router.get('/:id', [() => import('#controllers/profile_controller'), 'show'])
      router.get('', [() => import('#controllers/admin_controller'), 'listUsers']).use([middleware.auth(), middleware.admin()])
    })
    .prefix('users')

  router
    .group(() => {
      router.post('/:id/start', [() => import('#controllers/collection_progress_controller'), 'start'])
      router.get('/:id/details', [() => import('#controllers/collection_progress_controller'), 'details'])
      router.patch('/:id/entries', [() => import('#controllers/collection_progress_controller'), 'batch'])
      router.get('/:id/settings', [() => import('#controllers/collection_progress_controller'), 'settings'])
      router
        .put('/:id/settings', [() => import('#controllers/collection_progress_controller'), 'settings'])
        .as('collection_progress.update_settings')
      router.put('/:id/visibility', [() => import('#controllers/collection_progress_controller'), 'visibility'])
      router.post('/:id/reset', [() => import('#controllers/collection_progress_controller'), 'reset'])
      router.post('/:id/import/preview', [() => import('#controllers/collection_progress_controller'), 'preview'])
      router.post('/:id/import/commit', [() => import('#controllers/collection_progress_controller'), 'commit'])
      router.get('/:id/export', [() => import('#controllers/collection_progress_controller'), 'export'])
      router.get('/:id', [() => import('#controllers/user_checklists_controller'), 'show'])
      router.post('/:id', [() => import('#controllers/user_checklists_controller'), 'update'])
      router.post('/:id/import', [() => import('#controllers/collection_progress_controller'), 'legacyImport'])
    })
    .prefix('user-checklists')
    .use(middleware.auth())

  router.get('/shared/collections/:token', [() => import('#controllers/collection_progress_controller'), 'sharedView'])
}
