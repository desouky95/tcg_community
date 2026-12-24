import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { afterFetch, afterFind, beforeSave, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'
import Review from './review.ts'
import UserChecklist from './user_checklist.ts'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email', 'mobile'],
  passwordColumnName: 'password',
})

const EG_MOBILE = /^(?:\+?20|0)?(1\d{9})$/

/** National 10-digit part of an Egyptian mobile in any accepted format (010…, 2010…, +2010…). */
export function egyptMobileDigits(value: string) {
  return EG_MOBILE.exec(value.replace(/[\s()-]/g, ''))?.[1] ?? null
}

/** Stored form: +20XXXXXXXXXX for Egyptian mobiles; anything else is kept trimmed. */
export function normalizeMobile(value: string) {
  const digits = egyptMobileDigits(value)
  return digits ? `+20${digits}` : value.trim()
}

/** Older rows mix 010…, 2010… and +2010…, so match on the trailing national digits. */
export const MOBILE_DIGITS_SQL = "right(regexp_replace(mobile, '\\D', '', 'g'), 10)"

export default class User extends compose(UserSchema, AuthFinder) {
  static accessTokens = DbAccessTokensProvider.forModel(User)
  declare currentAccessToken?: AccessToken

  @column.dateTime({ serializeAs: null })
  declare emailVerifiedAt: DateTime | null

  @column({ serializeAs: null })
  declare lastIp: string | null

  @beforeSave()
  static normalizeIdentifiers(user: User) {
    if (user.$dirty.email && user.email) user.email = user.email.trim().toLowerCase()
    if (user.$dirty.mobile && user.mobile) user.mobile = normalizeMobile(user.mobile)
  }

  @beforeSave()
  static clearEmailVerificationOnChange(user: User) {
    if (user.$isPersisted && 'email' in user.$dirty) user.emailVerifiedAt = null
  }

  @hasMany(() => Review, { foreignKey: 'targetUserId' })
  declare reviews: HasMany<typeof Review>

  @hasMany(() => UserChecklist, {
    foreignKey: 'userId',
  })
  declare checklists: HasMany<typeof UserChecklist>

  @afterFind()
  static async calculateUserReputation(user: User) {
    await user.load('reviews')
    const positive = user.reviews.filter((review) => review.type === 'positive').length
    const negative = user.reviews.filter((review) => review.type === 'negative').length
    user.$extras.points = positive - negative
    user.$extras.positiveReviewsCount = positive
    user.$extras.negativeReviewsCount = negative
  }
  @afterFetch()
  static calculateReputation(users: User[]) {
    Promise.all(
      users.map(async (user) => {
        await user.load('reviews')
        const positive = user.reviews.filter((review) => review.type === 'positive').length
        const negative = user.reviews.filter((review) => review.type === 'negative').length
        user.$extras.points = positive - negative
        user.$extras.positiveReviewsCount = positive
        user.$extras.negativeReviewsCount = negative
      })
    )
  }
}
