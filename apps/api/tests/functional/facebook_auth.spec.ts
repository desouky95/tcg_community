/* eslint-disable @unicorn/no-await-expression-member */
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import hash from '@adonisjs/core/services/hash'
import { createHash } from 'node:crypto'
import { DateTime } from 'luxon'
import PendingExternalIdentity from '#models/pending_external_identity'
import ExternalIdentity from '#models/external_identity'
import User from '#models/user'
import db from '@adonisjs/lucid/services/db'
import { sessionFingerprint } from '#services/identity_service'

test.group('Facebook authentication boundaries', () => {
  test('rejects completion without a browser-bound pending identity', async ({ client }) => {
    const pending = await client.get('/api/v1/auth/oauth/facebook/pending')
    pending.assertStatus(410)
    const signup = await client.post('/api/v1/auth/oauth/facebook/signup').withCsrfToken().json({})
    signup.assertStatus(410)
    const link = await client.post('/api/v1/auth/oauth/facebook/link').withCsrfToken().json({})
    link.assertStatus(401)
  })
})

test.group('Google authentication boundaries', () => {
  test('rejects missing pending identities and unauthenticated linking', async ({ client }) => {
    ;(await client.get('/api/v1/auth/oauth/google/pending')).assertStatus(410)
    ;(await client.post('/api/v1/auth/oauth/google/signup').withCsrfToken().json({})).assertStatus(
      410
    )
    ;(await client.post('/api/v1/auth/oauth/google/link').withCsrfToken().json({})).assertStatus(
      401
    )
  })

  test('rejects unknown providers', async ({ client }) => {
    ;(await client.get('/api/v1/auth/oauth/unknown/pending')).assertStatus(404)
  })
  test('rejects a Google token without a session nonce', async ({ client }) => {
    const response = await client
      .post('/api/v1/auth/oauth/google/token')
      .withCsrfToken()
      .json({ credential: 'not-a-token' })
    response.assertStatus(401)
  })
})

const signupData = {
  fullName: 'Social Collector',
  username: 'social_collector',
  email: 'social@example.test',
  mobile: '+201012345678',
  password: 'password123',
  passwordConfirmation: 'password123',
  governorate: 'Cairo',
}
const nonce = 'social-test-nonce'
const bindingHash = createHash('sha256').update(nonce).digest('hex')
const browserSession = { facebook_pending_nonce: nonce }

test.group('Social identity Lucid persistence', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  for (const provider of ['facebook', 'google'] as const) {
    test(`${provider} completes signup once and preserves the password hash`, async ({
      client,
      assert,
    }) => {
      await PendingExternalIdentity.create({
        bindingHash,
        provider,
        providerSubject: 'social-subject',
        email: signupData.email,
        returnTo: '/dashboard',
        expiresAt: DateTime.now().plus({ minutes: 20 }),
      })
      const pending = await client
        .get(`/api/v1/auth/oauth/${provider}/pending`)
        .withSession(browserSession)
      pending.assertStatus(200)
      assert.notProperty(pending.body(), 'signupData')
      const signup = await client
        .post(`/api/v1/auth/oauth/${provider}/signup`)
        .withSession(browserSession)
        .withCsrfToken()
        .json(signupData)
      signup.assertStatus(202)
      const stored = await PendingExternalIdentity.findByOrFail('bindingHash', bindingHash)
      assert.isTrue(await hash.verify(stored.signupData!.passwordHash, signupData.password))
      assert.notProperty(stored.serialize(), 'signupData')
      await db
        .from('otp_challenges')
        .where({ mobile: signupData.mobile, purpose: `${provider}_signup` })
        .update({ code_hash: await hash.make('123456') })
      const payload = { mobile: signupData.mobile, otp: '123456' }
      ;(
        await client
          .post(`/api/v1/auth/oauth/${provider}/verify`)
          .withSession(browserSession)
          .withCsrfToken()
          .json({ ...payload, otp: '654321' })
      ).assertStatus(401)
      ;(
        await client
          .post(`/api/v1/auth/oauth/${provider}/verify`)
          .withSession(browserSession)
          .withCsrfToken()
          .json(payload)
      ).assertStatus(200)
      const user = await User.findByOrFail('mobile', signupData.mobile)
      assert.equal(user.password, stored.signupData!.passwordHash)
      assert.isTrue(await hash.verify(user.password!, signupData.password))
      ;(
        await client
          .post('/api/v1/auth/login')
          .withCsrfToken()
          .json({ uid: signupData.email, password: signupData.password })
      ).assertStatus(200)
      assert.exists(
        await ExternalIdentity.query().where('provider', provider).where('user_id', user.id).first()
      )
      assert.isNull(await PendingExternalIdentity.findBy('bindingHash', bindingHash))
      ;(
        await client
          .post(`/api/v1/auth/oauth/${provider}/verify`)
          .withSession(browserSession)
          .withCsrfToken()
          .json(payload)
      ).assertStatus(410)
    })

    test(`${provider} rolls back OTP consumption on a duplicate account`, async ({
      client,
      assert,
    }) => {
      await PendingExternalIdentity.create({
        bindingHash,
        provider,
        providerSubject: 'rollback-subject',
        returnTo: '/',
        expiresAt: DateTime.now().plus({ minutes: 20 }),
      })
      const signup = await client
        .post(`/api/v1/auth/oauth/${provider}/signup`)
        .withSession(browserSession)
        .withCsrfToken()
        .json(signupData)
      signup.assertStatus(202)
      await db
        .from('otp_challenges')
        .where({ mobile: signupData.mobile, purpose: `${provider}_signup` })
        .update({ code_hash: await hash.make('123456') })
      await User.create({
        username: signupData.username,
        mobile: '+201011111111',
        password: 'password123',
      })
      const verify = await client
        .post(`/api/v1/auth/oauth/${provider}/verify`)
        .withSession(browserSession)
        .withCsrfToken()
        .json({ mobile: signupData.mobile, otp: '123456' })
      verify.assertStatus(409)
      const challenge = await db
        .from('otp_challenges')
        .where({ mobile: signupData.mobile, purpose: `${provider}_signup` })
        .first()
      assert.isNull(challenge.consumed_at)
      assert.exists(await PendingExternalIdentity.findBy('bindingHash', bindingHash))
    })

    test(`${provider} enforces binding, expiry and provider isolation`, async ({ client }) => {
      await PendingExternalIdentity.create({
        bindingHash,
        provider,
        providerSubject: 'social-subject',
        returnTo: '/',
        expiresAt: DateTime.now().minus({ minutes: 1 }),
      })
      ;(
        await client.get(`/api/v1/auth/oauth/${provider}/pending`).withSession(browserSession)
      ).assertStatus(410)
      const pending = await PendingExternalIdentity.findByOrFail('bindingHash', bindingHash)
      pending.expiresAt = DateTime.now().plus({ minutes: 20 })
      await pending.save()
      ;(
        await client
          .get(`/api/v1/auth/oauth/${provider}/pending`)
          .withSession({ facebook_pending_nonce: 'different' })
      ).assertStatus(410)
      ;(
        await client
          .get(`/api/v1/auth/oauth/${provider === 'facebook' ? 'google' : 'facebook'}/pending`)
          .withSession(browserSession)
      ).assertStatus(410)
    })

    test(`${provider} links an authenticated account and rejects duplicate identity`, async ({
      client,
      assert,
    }) => {
      const user = await User.create({
        username: 'link_collector',
        mobile: '+201011111111',
        password: 'password123',
        isVerified: true,
      })
      await PendingExternalIdentity.create({
        bindingHash,
        provider,
        providerSubject: 'link-subject',
        returnTo: '/dashboard',
        expiresAt: DateTime.now().plus({ minutes: 20 }),
      })
      const session = {
        ...browserSession,
        facebook_link_user_id: user.id,
        auth_password_fingerprint: sessionFingerprint(user.password),
      }
      const linked = await client
        .post(`/api/v1/auth/oauth/${provider}/link`)
        .loginAs(user)
        .withSession(session)
        .withCsrfToken()
        .json({})
      linked.assertStatus(200)
      assert.equal(linked.body().returnTo, '/dashboard')
      await PendingExternalIdentity.create({
        bindingHash,
        provider,
        providerSubject: 'link-subject',
        returnTo: '/',
        expiresAt: DateTime.now().plus({ minutes: 20 }),
      })
      ;(
        await client
          .post(`/api/v1/auth/oauth/${provider}/link`)
          .loginAs(user)
          .withSession(session)
          .withCsrfToken()
          .json({})
      ).assertStatus(409)
      assert.exists(await PendingExternalIdentity.findBy('bindingHash', bindingHash))
    })
  }
})
