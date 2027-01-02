/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'drive.fs.serve': {
    methods: ["GET","HEAD"]
    pattern: '/uploads/*'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { '*': ParamValue[] }
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'admin.scrappers.scrapped': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/scrapper/done'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['history']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['history']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['history']>>>
    }
  }
  'admin.scrappers.start': {
    methods: ["POST"]
    pattern: '/api/v1/admin/scrapper/jobs'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/scraper').startScrapeJobValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/scraper').startScrapeJobValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'scrappers.approve': {
    methods: ["POST"]
    pattern: '/api/v1/admin/scrapper/jobs/:job/:key/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { job: ParamValue; key: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['approve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['approve']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['approve']>>>
    }
  }
  'catalogue.create_category': {
    methods: ["POST"]
    pattern: '/api/v1/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createCategory']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createCategory']>>>
    }
  }
  'catalogue.update_category': {
    methods: ["PUT"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/category').updateCategoryValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/category').updateCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['updateCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['updateCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['updateCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'catalogue.archive_category': {
    methods: ["DELETE"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveCategory']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveCategory']>>>
    }
  }
  'catalogue.create_subcategory': {
    methods: ["POST"]
    pattern: '/api/v1/categories/:id/subcategories'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createSubcategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createSubcategory']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['createSubcategory']>>>
    }
  }
  'checklists.store': {
    methods: ["POST"]
    pattern: '/api/v1/checklists'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/checklist').createChecklistValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/checklist').createChecklistValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'catalogue.archive_checklist': {
    methods: ["DELETE"]
    pattern: '/api/v1/checklists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveChecklist']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveChecklist']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['archiveChecklist']>>>
    }
  }
  'checklists.update': {
    methods: ["PUT"]
    pattern: '/api/v1/checklists/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/checklist').updateChecklistValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/checklist').updateChecklistValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'checklists.unpublish': {
    methods: ["POST"]
    pattern: '/api/v1/checklists/:id/unpublish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['unpublish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['unpublish']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['unpublish']>>>
    }
  }
  'catalogue.validate_import': {
    methods: ["POST"]
    pattern: '/api/v1/admin/catalogue-imports/validate'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['validateImport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['validateImport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['validateImport']>>>
    }
  }
  'catalogue.commit_import': {
    methods: ["POST"]
    pattern: '/api/v1/admin/catalogue-imports/:id/commit'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['commitImport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['commitImport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['commitImport']>>>
    }
  }
  'catalogue.rollback_import': {
    methods: ["POST"]
    pattern: '/api/v1/admin/catalogue-imports/:id/rollback'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['rollbackImport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['rollbackImport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['rollbackImport']>>>
    }
  }
  'admin.block_user': {
    methods: ["POST"]
    pattern: '/api/v1/admin/users/:id/block'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['blockUser']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['blockUser']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['blockUser']>>>
    }
  }
  'card_images.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/checklists/:id/card-images'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['index']>>>
    }
  }
  'card_images.update': {
    methods: ["POST"]
    pattern: '/api/v1/admin/checklists/:id/cards/:cardId/image'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; cardId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['update']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['update']>>>
    }
  }
  'card_images.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/checklists/:id/cards/:cardId/image'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; cardId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['destroy']>>>
    }
  }
  'auth.csrf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/csrf'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['csrf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['csrf']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['csrf']>>>
    }
  }
  'auth.request_otp': {
    methods: ["POST"]
    pattern: '/api/v1/auth/request-otp'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'auth.me': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
    }
  }
  'commerce.customer': {
    methods: ["POST"]
    pattern: '/api/v1/auth/commerce/customer'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce_customer').commerceCustomerValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce_customer').commerceCustomerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['customer']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['customer']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['customer']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.guest_contact': {
    methods: ["POST"]
    pattern: '/api/v1/auth/commerce/guest/contact'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/checkout_guest').guestContactValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/checkout_guest').guestContactValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestContact']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestContact']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestContact']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.guest_account': {
    methods: ["POST"]
    pattern: '/api/v1/auth/commerce/guest/account'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').guestAccountValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').guestAccountValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAccount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAccount']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAccount']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.guest_availability': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/commerce/guest/availability'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/checkout_guest').guestAvailabilityValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAvailability']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAvailability']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['guestAvailability']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.track_lookup': {
    methods: ["POST"]
    pattern: '/api/v1/auth/commerce/track'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/checkout_guest').orderTrackLookupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/checkout_guest').orderTrackLookupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackLookup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackLookup']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackLookup']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.track_view': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/commerce/track/:orderId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { orderId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackView']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackView']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['trackView']>>>
    }
  }
  'auth.username_availability': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/username-availability'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/user').usernameAvailabilityValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['usernameAvailability']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['usernameAvailability']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['usernameAvailability']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.signup': {
    methods: ["POST"]
    pattern: '/api/v1/auth/signup'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').signupValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').signupValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['signup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['signup']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['signup']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.resend_signup_email': {
    methods: ["POST"]
    pattern: '/api/v1/auth/email-verification/resend'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').requestSignupEmailValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').requestSignupEmailValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['resendSignupEmail']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['resendSignupEmail']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['resendSignupEmail']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.verify_signup_email': {
    methods: ["POST"]
    pattern: '/api/v1/auth/email-verification/confirm'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').confirmSignupEmailValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').confirmSignupEmailValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['verifySignupEmail']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['verifySignupEmail']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['verifySignupEmail']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.password_reset_request': {
    methods: ["POST"]
    pattern: '/api/v1/auth/password-reset/request'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').requestPasswordResetValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').requestPasswordResetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['requestPasswordReset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['requestPasswordReset']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['requestPasswordReset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.password_reset_confirm': {
    methods: ["POST"]
    pattern: '/api/v1/auth/password-reset/confirm'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').confirmPasswordResetValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').confirmPasswordResetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['confirmPasswordReset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['confirmPasswordReset']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['confirmPasswordReset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.verify_otp': {
    methods: ["POST"]
    pattern: '/api/v1/auth/verify-otp'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'auth.login': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'facebook_auth.google_nonce': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/oauth/google/nonce'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleNonce']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleNonce']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleNonce']>>>
    }
  }
  'facebook_auth.google_token': {
    methods: ["POST"]
    pattern: '/api/v1/auth/oauth/google/token'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').googleTokenValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').googleTokenValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleToken']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleToken']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['googleToken']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.oauth_signup': {
    methods: ["POST"]
    pattern: '/api/v1/auth/oauth/:provider/signup'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { provider: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'auth.oauth_verify': {
    methods: ["POST"]
    pattern: '/api/v1/auth/oauth/:provider/verify'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { provider: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'facebook_auth.pending': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/oauth/:provider/pending'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { provider: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['pending']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['pending']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['pending']>>>
    }
  }
  'facebook_auth.link': {
    methods: ["POST"]
    pattern: '/api/v1/auth/oauth/:provider/link'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { provider: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['link']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['link']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/facebook_auth_controller').default['link']>>>
    }
  }
  'auth.otp_login': {
    methods: ["POST"]
    pattern: '/api/v1/auth/otp-login'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'identity.delete_deactivated_account': {
    methods: ["POST"]
    pattern: '/api/v1/auth/deactivated-privacy-deletion'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/identity').deactivatedDeletionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/identity').deactivatedDeletionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deleteDeactivatedAccount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deleteDeactivatedAccount']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deleteDeactivatedAccount']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.password_recovery': {
    methods: ["POST"]
    pattern: '/api/v1/auth/password-recovery'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['mobileVerificationDisabled']>>>
    }
  }
  'auth.logout': {
    methods: ["POST"]
    pattern: '/api/v1/auth/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
    }
  }
  'categories.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['index']>>>
    }
  }
  'categories.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/categories/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/categories_controller').default['show']>>>
    }
  }
  'card_images.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/cards/:id/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/card_images_controller').default['show']>>>
    }
  }
  'checklists.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checklists'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['index']>>>
    }
  }
  'checklists.cover': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checklists/:id/cover'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['cover']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['cover']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['cover']>>>
    }
  }
  'checklists.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checklists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['show']>>>
    }
  }
  'cards.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checklists/:id/cards'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/cards_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/cards_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/cards_controller').default['index']>>>
    }
  }
  'checklists.download': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/checklists/:id/download'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['download']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['download']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/checklists_controller').default['download']>>>
    }
  }
  'catalogue.cards': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalogue/cards'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['cards']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['cards']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['cards']>>>
    }
  }
  'catalogue.card': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/catalogue/cards/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['card']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['card']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/catalogue_controller').default['card']>>>
    }
  }
  'conversations.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/conversations'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['index']>>>
    }
  }
  'conversations.find_or_create': {
    methods: ["POST"]
    pattern: '/api/v1/conversations/find-or-create'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['findOrCreate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['findOrCreate']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['findOrCreate']>>>
    }
  }
  'conversations.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/conversations/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['show']>>>
    }
  }
  'conversations.store_message': {
    methods: ["POST"]
    pattern: '/api/v1/conversations/:id/messages'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['storeMessage']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['storeMessage']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/conversations_controller').default['storeMessage']>>>
    }
  }
  'scrappers.collections': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/scrapper/collections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['collections']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['collections']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['collections']>>>
    }
  }
  'scrappers.scrapped': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/scrapper/done'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['scrapped']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['scrapped']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['scrapped']>>>
    }
  }
  'scrappers.start': {
    methods: ["POST"]
    pattern: '/api/v1/scrapper/jobs'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/scraper').startScrapeJobValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/scraper').startScrapeJobValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['start']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'scrappers.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/scrapper/jobs/:jobId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { jobId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/scrappers_controller').default['show']>>>
    }
  }
  'swaps.search': {
    methods: ["POST"]
    pattern: '/api/v1/swaps/search'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/swap').swapSearchValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/swap').swapSearchValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'swaps.match': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/swaps/:userId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { userId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['match']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['match']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swaps_controller').default['match']>>>
    }
  }
  'swap_deals.store': {
    methods: ["POST"]
    pattern: '/api/v1/swap-deals'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['store']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['store']>>>
    }
  }
  'swap_deals.accept': {
    methods: ["POST"]
    pattern: '/api/v1/swap-deals/:id/accept'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['accept']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['accept']>>>
    }
  }
  'swap_deals.update_postal': {
    methods: ["POST"]
    pattern: '/api/v1/swap-deals/:id/postal'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['updatePostal']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['updatePostal']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['updatePostal']>>>
    }
  }
  'swap_deals.mark_received': {
    methods: ["POST"]
    pattern: '/api/v1/swap-deals/:id/received'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['markReceived']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['markReceived']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['markReceived']>>>
    }
  }
  'swap_deals.scan_qr': {
    methods: ["POST"]
    pattern: '/api/v1/swap-deals/:id/scan-qr'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['scanQr']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['scanQr']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/swap_deals_controller').default['scanQr']>>>
    }
  }
  'collection_progress.public_view': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:userId/collections/:checklistId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { userId: ParamValue; checklistId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['publicView']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['publicView']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['publicView']>>>
    }
  }
  'reviews.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:id/reviews'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['index']>>>
    }
  }
  'reviews.store': {
    methods: ["POST"]
    pattern: '/api/v1/users/:targetUserId/reviews'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/review').addReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { targetUserId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/review').addReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/reviews_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'profile.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'admin.list_users': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/users'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['listUsers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['listUsers']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/admin_controller').default['listUsers']>>>
    }
  }
  'collection_progress.start': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id/start'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['start']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['start']>>>
    }
  }
  'collection_progress.details': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/user-checklists/:id/details'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['details']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['details']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['details']>>>
    }
  }
  'collection_progress.batch': {
    methods: ["PATCH"]
    pattern: '/api/v1/user-checklists/:id/entries'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionBatchValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionBatchValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['batch']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['batch']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['batch']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.settings': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/user-checklists/:id/settings'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/collection').collectionSettingsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.update_settings': {
    methods: ["PUT"]
    pattern: '/api/v1/user-checklists/:id/settings'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionSettingsValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionSettingsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['settings']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.visibility': {
    methods: ["PUT"]
    pattern: '/api/v1/user-checklists/:id/visibility'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionVisibilityValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionVisibilityValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['visibility']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['visibility']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['visibility']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.reset': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id/reset'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionResetValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionResetValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['reset']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['reset']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.preview': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id/import/preview'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionImportValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionImportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['preview']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['preview']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['preview']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.commit': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id/import/commit'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/collection').collectionImportValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/collection').collectionImportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['commit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['commit']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['commit']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.export': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/user-checklists/:id/export'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['export']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['export']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['export']>>>
    }
  }
  'user_checklists.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/user-checklists/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['show']>>>
    }
  }
  'user_checklists.update': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user_checklist').updateOrCreateUserChecklistValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user_checklist').updateOrCreateUserChecklistValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/user_checklists_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'collection_progress.legacy_import': {
    methods: ["POST"]
    pattern: '/api/v1/user-checklists/:id/import'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['legacyImport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['legacyImport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['legacyImport']>>>
    }
  }
  'collection_progress.shared_view': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/shared/collections/:token'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { token: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['sharedView']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['sharedView']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['sharedView']>>>
    }
  }
  'collection_progress.dashboard': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/collections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['dashboard']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['dashboard']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/collection_progress_controller').default['dashboard']>>>
    }
  }
  'commerce.orders': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/commerce/orders'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['orders']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['orders']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['orders']>>>
    }
  }
  'commerce.order': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/commerce/orders/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['order']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['order']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['order']>>>
    }
  }
  'commerce.addresses': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/commerce/addresses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['addresses']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['addresses']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['addresses']>>>
    }
  }
  'commerce.token': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/commerce/token'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['token']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['token']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['token']>>>
    }
  }
  'commerce.create_address': {
    methods: ["POST"]
    pattern: '/api/v1/account/commerce/addresses'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce_account').addressValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce_account').addressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['createAddress']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['createAddress']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['createAddress']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.update_address': {
    methods: ["PUT"]
    pattern: '/api/v1/account/commerce/addresses/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/commerce_account').addressValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/commerce_account').addressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['updateAddress']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['updateAddress']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['updateAddress']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce.delete_address': {
    methods: ["DELETE"]
    pattern: '/api/v1/account/commerce/addresses/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['deleteAddress']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['deleteAddress']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_controller').default['deleteAddress']>>>
    }
  }
  'account.profile.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/profile'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'profile.update': {
    methods: ["PUT"]
    pattern: '/api/v1/account/profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'identity.get_preferences': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/preferences'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPreferences']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPreferences']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPreferences']>>>
    }
  }
  'identity.preferences': {
    methods: ["PUT"]
    pattern: '/api/v1/account/preferences'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/identity').preferencesValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/identity').preferencesValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['preferences']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['preferences']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['preferences']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'identity.deactivate': {
    methods: ["POST"]
    pattern: '/api/v1/account/deactivate'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/identity').accountActionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/identity').accountActionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deactivate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deactivate']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deactivate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'identity.export_personal_data': {
    methods: ["POST"]
    pattern: '/api/v1/account/privacy-exports'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['exportPersonalData']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['exportPersonalData']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['exportPersonalData']>>>
    }
  }
  'identity.list_personal_exports': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/privacy-exports'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['listPersonalExports']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['listPersonalExports']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['listPersonalExports']>>>
    }
  }
  'identity.get_personal_export': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/privacy-exports/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPersonalExport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPersonalExport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['getPersonalExport']>>>
    }
  }
  'identity.download_personal_export': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/privacy-exports/:id/download'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['downloadPersonalExport']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['downloadPersonalExport']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['downloadPersonalExport']>>>
    }
  }
  'identity.delete_personal_data': {
    methods: ["POST"]
    pattern: '/api/v1/account/privacy-deletions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/identity').accountActionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/identity').accountActionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deletePersonalData']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deletePersonalData']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['deletePersonalData']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'commerce_catalog.collections': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/internal/card-catalog/collections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collections']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collections']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collections']>>>
    }
  }
  'commerce_catalog.collection': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/internal/card-catalog/collections/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collection']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collection']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['collection']>>>
    }
  }
  'commerce_catalog.cards': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/internal/card-catalog/collections/:id/cards'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['cards']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['cards']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['cards']>>>
    }
  }
  'commerce_catalog.batch': {
    methods: ["POST"]
    pattern: '/api/v1/internal/card-catalog/cards/batch'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['batch']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['batch']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/commerce_catalog_controller').default['batch']>>>
    }
  }
  'identity.marketing_opt_out': {
    methods: ["POST"]
    pattern: '/api/v1/internal/marketing-opt-outs'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/identity').marketingOptOutValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/identity').marketingOptOutValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['marketingOptOut']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['marketingOptOut']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/identity_controller').default['marketingOptOut']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'configs.config': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/config'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/configs_controller').default['config']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/configs_controller').default['config']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/configs_controller').default['config']>>>
    }
  }
  'oauth_provider.authorize': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/oauth/authorize'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['authorize']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['authorize']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['authorize']>>>
    }
  }
  'oauth_provider.decide': {
    methods: ["POST"]
    pattern: '/api/v1/oauth/authorize'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['decide']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['decide']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['decide']>>>
    }
  }
  'oauth_provider.token': {
    methods: ["POST"]
    pattern: '/api/v1/oauth/token'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['token']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['token']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['token']>>>
    }
  }
  'oauth_provider.userinfo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/oauth/userinfo'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['userinfo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['userinfo']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/oauth_provider_controller').default['userinfo']>>>
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
