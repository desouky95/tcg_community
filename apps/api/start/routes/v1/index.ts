import router from '@adonisjs/core/services/router'
import accountRoutes from './account.routes.ts'
import adminRoutes from './admin.routes.ts'
import authRoutes from './auth.routes.ts'
import categoriesRoutes from './categories.routes.ts'
import checklistsRoutes from './checklists.routes.ts'
import conversationsRoutes from './conversations.routes.ts'
import scrapperRoutes from './scrapper.routes.ts'
import swapsRoutes from './swaps.routes.ts'
import usersRoutes from './users.routes.ts'
import commerceCatalogRoutes from './commerce-catalog.routes.ts'
import configRoutes from './config.routes.ts'
import oauthRoutes from './oauth.routes.ts'

router
  .group(() => {
    adminRoutes()
    authRoutes()
    categoriesRoutes()
    checklistsRoutes()
    conversationsRoutes()
    scrapperRoutes()
    swapsRoutes()
    usersRoutes()
    accountRoutes()
    commerceCatalogRoutes()
    configRoutes()
    oauthRoutes()
  })
  .prefix('/api/v1')
