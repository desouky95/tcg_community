import User, { normalizeMobile } from '#models/user'
import UserTransformer, { profileCollections } from '#transformers/user_transformer'
import type { HttpContext } from '@adonisjs/core/http'
import { updateProfileValidator } from '#validators/user'
import { CommerceCustomerService } from '#services/commerce_customer_service'
import { errorBody, lockUnchanged } from '#services/identity_service'
import db from '@adonisjs/lucid/services/db'

export default class ProfileController {
  async update({ auth, request, response, serialize }: HttpContext) {
    const member = await auth.authenticateUsing(['web'])
    const data = await request.validateUsing(updateProfileValidator, {
      meta: { userId: member.id },
    })

    // Locked: an email confirmation running at the same time would mark the new email as confirmed.
    let commerceChanged = false
    const user = await db.transaction(async (trx) => {
      const locked = await lockUnchanged(member, trx)
      if (!locked) return null
      // Verification is suspended (AUTH-012): a new number clears verification without an OTP challenge.
      if (data.mobile && normalizeMobile(data.mobile) !== normalizeMobile(locked.mobile ?? ''))
        locked.isVerified = false
      locked.merge(data)
      commerceChanged = 'email' in locked.$dirty || 'fullName' in locked.$dirty
      return locked.save()
    })
    if (!user)
      return response.abort(errorBody('session_expired', 'Your session is no longer active'), 401)
    // Medusa copies these only when linking; resolveForUser never throws, so the save cannot be undone by it.
    if (commerceChanged) void new CommerceCustomerService().syncProfile(user)
    const updated = (await serialize(UserTransformer.transform(user))).data

    return response.json({
      data: {
        message: 'Profile updated successfully',
        user: updated,
      },
      message: 'Profile updated successfully',
      user: updated,
    })
  }

  async show({ auth, params, serialize }: HttpContext) {
    const id = params.id
    if (id) {
      const user = await User.findByOrFail('id', id)
      const privacy = JSON.parse(user.privacyPreferences ?? '{}') as {
        showProfile?: boolean
        showCollection?: boolean
      }
      const isAdmin = auth.user?.role === 'admin' || auth.user?.role === 'super_admin'
      if (!isAdmin && (user.status !== 'active' || user.blocked || privacy.showProfile === false))
        return { data: null }
      const collections =
        isAdmin || privacy.showCollection !== false
          ? await profileCollections(user.id, !isAdmin)
          : { checklists: [], categories: [] }
      return serialize({
        ...collections,
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        governorate: user.governorate,
        isVerified: user.isVerified,
        status: user.status,
      })
    }
    const user = await auth.authenticateUsing(['web'])

    await (user as User).load('checklists', (q) =>
      q.preload('checklist', (c) => c.preload('category').preload('subcategory'))
    )

    return serialize(UserTransformer.transform(user).useVariant('toExtendedProfile'))
  }
}
