/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  drive: {
    fs: {
      serve: typeof routes['drive.fs.serve']
    }
  }
  admin: {
    scrappers: {
      scrapped: typeof routes['admin.scrappers.scrapped']
      start: typeof routes['admin.scrappers.start']
    }
    blockUser: typeof routes['admin.block_user']
    listUsers: typeof routes['admin.list_users']
  }
  scrappers: {
    approve: typeof routes['scrappers.approve']
    collections: typeof routes['scrappers.collections']
    scrapped: typeof routes['scrappers.scrapped']
    start: typeof routes['scrappers.start']
    show: typeof routes['scrappers.show']
  }
  catalogue: {
    createCategory: typeof routes['catalogue.create_category']
    updateCategory: typeof routes['catalogue.update_category']
    archiveCategory: typeof routes['catalogue.archive_category']
    createSubcategory: typeof routes['catalogue.create_subcategory']
    archiveChecklist: typeof routes['catalogue.archive_checklist']
    validateImport: typeof routes['catalogue.validate_import']
    commitImport: typeof routes['catalogue.commit_import']
    rollbackImport: typeof routes['catalogue.rollback_import']
    cards: typeof routes['catalogue.cards']
    card: typeof routes['catalogue.card']
  }
  checklists: {
    store: typeof routes['checklists.store']
    update: typeof routes['checklists.update']
    unpublish: typeof routes['checklists.unpublish']
    index: typeof routes['checklists.index']
    cover: typeof routes['checklists.cover']
    show: typeof routes['checklists.show']
    download: typeof routes['checklists.download']
  }
  cardImages: {
    index: typeof routes['card_images.index']
    update: typeof routes['card_images.update']
    destroy: typeof routes['card_images.destroy']
    show: typeof routes['card_images.show']
  }
  auth: {
    csrf: typeof routes['auth.csrf']
    requestOtp: typeof routes['auth.request_otp']
    me: typeof routes['auth.me']
    usernameAvailability: typeof routes['auth.username_availability']
    signup: typeof routes['auth.signup']
    resendSignupEmail: typeof routes['auth.resend_signup_email']
    verifySignupEmail: typeof routes['auth.verify_signup_email']
    passwordResetRequest: typeof routes['auth.password_reset_request']
    passwordResetConfirm: typeof routes['auth.password_reset_confirm']
    verifyOtp: typeof routes['auth.verify_otp']
    login: typeof routes['auth.login']
    oauthSignup: typeof routes['auth.oauth_signup']
    oauthVerify: typeof routes['auth.oauth_verify']
    otpLogin: typeof routes['auth.otp_login']
    passwordRecovery: typeof routes['auth.password_recovery']
    logout: typeof routes['auth.logout']
  }
  commerce: {
    customer: typeof routes['commerce.customer']
    guestContact: typeof routes['commerce.guest_contact']
    guestAccount: typeof routes['commerce.guest_account']
    guestAvailability: typeof routes['commerce.guest_availability']
    trackLookup: typeof routes['commerce.track_lookup']
    trackView: typeof routes['commerce.track_view']
    orders: typeof routes['commerce.orders']
    order: typeof routes['commerce.order']
    addresses: typeof routes['commerce.addresses']
    token: typeof routes['commerce.token']
    createAddress: typeof routes['commerce.create_address']
    updateAddress: typeof routes['commerce.update_address']
    deleteAddress: typeof routes['commerce.delete_address']
  }
  facebookAuth: {
    googleNonce: typeof routes['facebook_auth.google_nonce']
    googleToken: typeof routes['facebook_auth.google_token']
    pending: typeof routes['facebook_auth.pending']
    link: typeof routes['facebook_auth.link']
  }
  identity: {
    deleteDeactivatedAccount: typeof routes['identity.delete_deactivated_account']
    getPreferences: typeof routes['identity.get_preferences']
    preferences: typeof routes['identity.preferences']
    deactivate: typeof routes['identity.deactivate']
    exportPersonalData: typeof routes['identity.export_personal_data']
    listPersonalExports: typeof routes['identity.list_personal_exports']
    getPersonalExport: typeof routes['identity.get_personal_export']
    downloadPersonalExport: typeof routes['identity.download_personal_export']
    deletePersonalData: typeof routes['identity.delete_personal_data']
    marketingOptOut: typeof routes['identity.marketing_opt_out']
  }
  categories: {
    index: typeof routes['categories.index']
    show: typeof routes['categories.show']
  }
  cards: {
    index: typeof routes['cards.index']
  }
  conversations: {
    index: typeof routes['conversations.index']
    findOrCreate: typeof routes['conversations.find_or_create']
    show: typeof routes['conversations.show']
    storeMessage: typeof routes['conversations.store_message']
  }
  swaps: {
    search: typeof routes['swaps.search']
    match: typeof routes['swaps.match']
  }
  swapDeals: {
    store: typeof routes['swap_deals.store']
    accept: typeof routes['swap_deals.accept']
    updatePostal: typeof routes['swap_deals.update_postal']
    markReceived: typeof routes['swap_deals.mark_received']
    scanQr: typeof routes['swap_deals.scan_qr']
  }
  collectionProgress: {
    publicView: typeof routes['collection_progress.public_view']
    start: typeof routes['collection_progress.start']
    details: typeof routes['collection_progress.details']
    batch: typeof routes['collection_progress.batch']
    settings: typeof routes['collection_progress.settings']
    updateSettings: typeof routes['collection_progress.update_settings']
    visibility: typeof routes['collection_progress.visibility']
    reset: typeof routes['collection_progress.reset']
    preview: typeof routes['collection_progress.preview']
    commit: typeof routes['collection_progress.commit']
    export: typeof routes['collection_progress.export']
    legacyImport: typeof routes['collection_progress.legacy_import']
    sharedView: typeof routes['collection_progress.shared_view']
    dashboard: typeof routes['collection_progress.dashboard']
  }
  reviews: {
    index: typeof routes['reviews.index']
    store: typeof routes['reviews.store']
  }
  profile: {
    show: typeof routes['profile.show']
    update: typeof routes['profile.update']
  }
  userChecklists: {
    show: typeof routes['user_checklists.show']
    update: typeof routes['user_checklists.update']
  }
  account: {
    profile: {
      show: typeof routes['account.profile.show']
    }
  }
  commerceCatalog: {
    collections: typeof routes['commerce_catalog.collections']
    collection: typeof routes['commerce_catalog.collection']
    cards: typeof routes['commerce_catalog.cards']
    batch: typeof routes['commerce_catalog.batch']
  }
  configs: {
    config: typeof routes['configs.config']
  }
  oauthProvider: {
    authorize: typeof routes['oauth_provider.authorize']
    decide: typeof routes['oauth_provider.decide']
    token: typeof routes['oauth_provider.token']
    userinfo: typeof routes['oauth_provider.userinfo']
  }
}
