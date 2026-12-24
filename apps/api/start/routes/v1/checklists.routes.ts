import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

export default () => {
  // Public so storefront visitors can load card art.
  router.get('/cards/:id/image', [() => import('#controllers/card_images_controller'), 'show'])

  // Read-only browsing is public; the global silent auth still attaches a signed-in user.
  router
    .group(() => {
      router.get('/', [() => import('#controllers/checklists_controller'), 'index'])
      router.get('/:id/cover', [() => import('#controllers/checklists_controller'), 'cover'])
      router.get('/:id', [() => import('#controllers/checklists_controller'), 'show'])
      router.get('/:id/cards', [() => import('#controllers/cards_controller'), 'index'])
    })
    .prefix('checklists')
  router
    .get('/checklists/:id/download', [() => import('#controllers/checklists_controller'), 'download'])
    .use(middleware.auth())

  router
    .group(() => {
      router.get('/cards', [() => import('#controllers/catalogue_controller'), 'cards'])
      router.get('/cards/:id', [() => import('#controllers/catalogue_controller'), 'card'])
    })
    .prefix('catalogue')
    .use(middleware.auth())
}
