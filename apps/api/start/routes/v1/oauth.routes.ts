import router from '@adonisjs/core/services/router'
import { middleware } from '#start/kernel'
import { oauthBrowser, oauthServer } from '#start/limiter'

const OauthProvider = () => import('#controllers/oauth_provider_controller')

export default () => {
  router
    .group(() => {
      router.get('authorize', [OauthProvider, 'authorize']).use(oauthBrowser)
      router.post('authorize', [OauthProvider, 'decide']).use([middleware.auth(), oauthBrowser])
      router.post('token', [OauthProvider, 'token']).use(oauthServer)
      router.get('userinfo', [OauthProvider, 'userinfo']).use(oauthServer)
    })
    .prefix('oauth')
}
