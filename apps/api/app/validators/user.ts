import vine, { SimpleMessagesProvider } from '@vinejs/vine'
import type { Database } from '@adonisjs/lucid/database'
import { egyptMobileDigits, MOBILE_DIGITS_SQL } from '#models/user'

/**
 * Shared rules for email and password.
 */
const username = () =>
  vine
    .string()
    .minLength(3)
    .maxLength(50)
    .regex(/^[a-zA-Z0-9_]+$/)
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)

/** Unique across every stored format of the same Egyptian mobile; `exceptId` skips the caller. */
const mobileIsFree = async (db: Database, value: string, exceptId?: number) => {
  const digits = egyptMobileDigits(value)
  const query = db.from('users').select('id')
  if (digits) query.whereRaw(`${MOBILE_DIGITS_SQL} = ?`, [digits])
  else query.where('mobile', value)
  if (exceptId) query.whereNot('id', exceptId)
  return !(await query.first())
}
const uniqueMobile = () =>
  vine
    .string()
    .mobile({ locale: ['ar-EG'] })
    .maxLength(20)
    .unique((db, value) => mobileIsFree(db, value))

export const EGYPT_GOVERNORATES = [
  'Cairo',
  'Alexandria',
  'Giza',
  'Dakahlia',
  'Red Sea',
  'Beheira',
  'Fayoum',
  'Gharbia',
  'Ismailia',
  'Monufia',
  'Minya',
  'Qalyubia',
  'New Valley',
  'Sharqia',
  'Suez',
  'Aswan',
  'Assiut',
  'Beni Suef',
  'Port Said',
  'Damietta',
  'South Sinai',
  'Kafr El Sheikh',
  'Matrouh',
  'Luxor',
  'Qena',
  'Sohag',
  'North Sinai',
] as const

/**
 * Validator to use when performing self-signup (Metadata stage)
 */
export const signupValidator = vine.create({
  fullName: vine.string().minLength(3).maxLength(255),
  username: username().unique({ table: 'users', column: 'username', caseInsensitive: true }),
  email: email().unique({ table: 'users', column: 'email', caseInsensitive: true }),
  mobile: uniqueMobile(),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
  governorate: vine.enum(EGYPT_GOVERNORATES),
  locale: vine.enum(['en', 'ar'] as const).optional(),
})

signupValidator.messagesProvider = new SimpleMessagesProvider({
  'fullName.minLength': 'Full name must be at least 3 characters.',
  'username.regex': 'Username can only contain letters, numbers and underscores.',
  'username.minLength': 'Username must be at least 3 characters.',
  'username.database.unique': 'This username is already taken. Try another one.',
  'email.email': 'Enter a valid email address.',
  'email.database.unique': 'An account already uses this email. Sign in or reset your password instead.',
  'mobile.mobile': 'Enter a valid Egyptian mobile number, for example 010 1234 5678.',
  'mobile.database.unique': 'An account already uses this mobile number. Sign in instead.',
  'password.minLength': 'Password must be at least 8 characters.',
  'password.maxLength': 'Password must be at most 32 characters.',
  'passwordConfirmation.sameAs': "Passwords don't match.",
  'governorate.enum': 'Choose your governorate.',
  'required': 'The {{ field }} field is required.',
})

/** Account created from a just-placed guest order; email, name and phone come from the order. */
export const guestAccountValidator = vine.create({
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/** The order phone is kept on the guest account only when it is a valid, unused EG mobile. */
export const guestMobileValidator = vine.create({ mobile: uniqueMobile() })

export const usernameAvailabilityValidator = vine.create({ username: username() })

export const requestSignupEmailValidator = vine.create({ email: email() })

export const confirmSignupEmailValidator = vine.create({
  user: vine.number().positive().withoutDecimals(),
  token: vine.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: vine.string().maxLength(32).optional(),
})

export const requestPasswordResetValidator = vine.create({
  email: vine.string().trim().email().maxLength(254),
})

export const confirmPasswordResetValidator = vine.create({
  user: vine.number().range([1, 2147483647]).withoutDecimals(),
  token: vine.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator for email or mobile/password login
 */
export const loginValidator = vine.create({
  uid: vine.string().minLength(3),
  password: password(),
})

/**
 * Validator for requesting OTP
 */
export const requestOtpValidator = vine.create({
  mobile: vine.string().mobile(),
})

/**
 * Validator for signup with mobile, fullName, and username
 */
export const signupOtpValidator = vine.create({
  mobile: vine.string().mobile().unique({ table: 'users', column: 'mobile' }),
  fullName: vine.string(),
  username: vine.string().unique({ table: 'users', column: 'username' }),
  governorate: vine.enum(EGYPT_GOVERNORATES),
})

/**
 * Validator for verifying OTP
 */
export const googleTokenValidator = vine.create({
  credential: vine.string().maxLength(4096),
  destination: vine.enum(['public', 'collector']).optional(),
  returnTo: vine.string().maxLength(2048).optional(),
})

export const verifyOtpValidator = vine.create({
  mobile: vine.string().mobile(),
  otp: vine.string().regex(/^\d{6}$/),
})

/**
 * Validator for updating user profile
 */
export const updateProfileValidator = vine.create({
  fullName: vine.string().minLength(3).optional(),
  email: email()
    .unique({
      table: 'users',
      column: 'email',
      caseInsensitive: true,
      filter: (query, _value, field) => {
        query.whereNot('id', field.meta.userId)
      },
    })
    .optional(),
  mobile: vine
    .string()
    .mobile({ locale: ['ar-EG'] })
    .unique((db, value, field) => mobileIsFree(db, value, field.meta.userId))
    .optional(),
  governorate: vine.enum(EGYPT_GOVERNORATES).optional(),
  notReadyForSwap: vine.boolean().optional(),
})
