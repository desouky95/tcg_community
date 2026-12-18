import User, { normalizeMobile } from '#models/user'
import UserTransformer, { profileCollections } from '#transformers/user_transformer'
import type { HttpContext } from '@adonisjs/core/http'
import { updateProfileValidator } from '#validators/user'
import { CommerceCustomerService } from '#services/commerce_customer_service'

export default class ProfileController {
  async update({ auth, request, response, serialize }: HttpContext) {
    const user = await auth.authenticateUsing(['web'])
    const data = await request.validateUsing(updateProfileValidator, {
      meta: { userId: user.id },
    })

    // Verification is suspended (AUTH-012): a new number clears verification without an OTP challenge.
    if (data.mobile && normalizeMobile(data.mobile) !== normalizeMobile(user.mobile ?? '')) user.isVerified = false
    user.merge(data)
    const commerceChanged = 'email' in user.$dirty || 'fullName' in user.$dirty
    await user.save()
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
