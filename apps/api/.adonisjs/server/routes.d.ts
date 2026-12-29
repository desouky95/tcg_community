import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'admin.scrappers.scrapped': { paramsTuple?: []; params?: {} }
    'admin.scrappers.start': { paramsTuple?: []; params?: {} }
    'auth.request_otp': { paramsTuple?: []; params?: {} }
    'auth.password_reset_request': { paramsTuple?: []; params?: {} }
    'auth.password_reset_confirm': { paramsTuple?: []; params?: {} }
    'auth.verify_otp': { paramsTuple?: []; params?: {} }
    'auth.oauth_signup': { paramsTuple: [ParamValue]; params: {'provider': ParamValue} }
    'auth.oauth_verify': { paramsTuple: [ParamValue]; params: {'provider': ParamValue} }
    'auth.otp_login': { paramsTuple?: []; params?: {} }
    'auth.password_recovery': { paramsTuple?: []; params?: {} }
    'collection_progress.update_settings': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'oauth_provider.authorize': { paramsTuple?: []; params?: {} }
    'oauth_provider.decide': { paramsTuple?: []; params?: {} }
    'oauth_provider.token': { paramsTuple?: []; params?: {} }
    'oauth_provider.userinfo': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'admin.scrappers.scrapped': { paramsTuple?: []; params?: {} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'oauth_provider.authorize': { paramsTuple?: []; params?: {} }
    'oauth_provider.userinfo': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'admin.scrappers.scrapped': { paramsTuple?: []; params?: {} }
    'account.profile.show': { paramsTuple?: []; params?: {} }
    'oauth_provider.authorize': { paramsTuple?: []; params?: {} }
    'oauth_provider.userinfo': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'admin.scrappers.start': { paramsTuple?: []; params?: {} }
    'auth.request_otp': { paramsTuple?: []; params?: {} }
    'auth.password_reset_request': { paramsTuple?: []; params?: {} }
    'auth.password_reset_confirm': { paramsTuple?: []; params?: {} }
    'auth.verify_otp': { paramsTuple?: []; params?: {} }
    'auth.oauth_signup': { paramsTuple: [ParamValue]; params: {'provider': ParamValue} }
    'auth.oauth_verify': { paramsTuple: [ParamValue]; params: {'provider': ParamValue} }
    'auth.otp_login': { paramsTuple?: []; params?: {} }
    'auth.password_recovery': { paramsTuple?: []; params?: {} }
    'oauth_provider.decide': { paramsTuple?: []; params?: {} }
    'oauth_provider.token': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'collection_progress.update_settings': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
  }
  PATCH: {
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}