import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

export default () => {
  router
    .group(() => {
      router
        .get('/done', [() => import('#controllers/scrappers_controller'), 'history'])
        .as('admin.scrappers.scrapped')
      router
        .post('/jobs', [() => import('#controllers/scrappers_controller'), 'start'])
        .as('admin.scrappers.start')
      router.post('/jobs/:job/:key/approve', [
        () => import('#controllers/scrappers_controller'),
        'approve',
      ])
    })
    .prefix('/admin/scrapper')
    .use(middleware.admin({ allowAdmin: true }))

  router
    .group(() => {
      router.post('/categories', [
        () => import('#controllers/catalogue_controller'),
        'createCategory',
      ])
      router.put('/categories/:id', [
        () => import('#controllers/catalogue_controller'),
        'updateCategory',
      ])
      router.delete('/categories/:id', [
        () => import('#controllers/catalogue_controller'),
        'archiveCategory',
      ])
      router.post('/categories/:id/subcategories', [
        () => import('#controllers/catalogue_controller'),
        'createSubcategory',
      ])
    })
    .use(middleware.admin({ allowAdmin: true }))

  router
    .group(() => {
      router.post('/checklists', [() => import('#controllers/checklists_controller'), 'store'])
      router.delete('/checklists/:id', [
        () => import('#controllers/catalogue_controller'),
        'archiveChecklist',
      ])
    })
    .use(middleware.admin())

  router
    .put('/checklists/:id', [() => import('#controllers/checklists_controller'), 'update'])
    .use(middleware.admin({ allowAdmin: true }))

  router
    .post('/checklists/:id/unpublish', [
      () => import('#controllers/checklists_controller'),
      'unpublish',
    ])
    .use(middleware.admin({ allowAdmin: true }))

  router
    .group(() => {
      router.post('/catalogue-imports/validate', [
        () => import('#controllers/catalogue_controller'),
        'validateImport',
      ])
      router.post('/catalogue-imports/:id/commit', [
        () => import('#controllers/catalogue_controller'),
        'commitImport',
      ])
      router.post('/catalogue-imports/:id/rollback', [
        () => import('#controllers/catalogue_controller'),
        'rollbackImport',
      ])
      router.post('/users/:id/block', [() => import('#controllers/admin_controller'), 'blockUser'])
    })
    .prefix('admin')
    .use(middleware.admin())
}
