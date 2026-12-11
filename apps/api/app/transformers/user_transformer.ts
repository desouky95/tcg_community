import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'
import UserChecklistTransformer from './user_checklist_transformer.ts'
import Category from '#models/category'
import UserChecklist from '#models/user_checklist'
import CategoryTransformer from './category_transformer.ts'

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    return {
      ...this.pick(this.resource, [
        'id',
        'fullName',
        'username',
        'mobile',
        'email',
        'role',
        'blocked',
        'isVerified',
        'notReadyForSwap',
        'status',
        'locale',
        'theme',
        'version',
        'username',
        'governorate',
        'lastLoginAt',
        'createdAt',
        'updatedAt',
      ]),
      emailVerified: Boolean(this.resource.emailVerifiedAt),
      ...this.resource.$extras,

      // checklists: UserChecklistTransformer.transform(this.resource.checklists),
    }
  }
  toProfile() {
    return {
      ...this.toObject(),
      positiveReviewsCount: Number(this.resource.$extras.positiveReviewsCount || 0),
      negativeReviewsCount: Number(this.resource.$extras.negativeReviewsCount || 0),
      points: Number(this.resource.$extras.points || 0),
      checklists: UserChecklistTransformer.transform(this.resource.checklists),
    }
  }

  async toExtendedProfile() {
    return { ...this.toProfile(), ...(await profileCollections(this.resource.id)) }
  }
}

const LIST_COLUMNS = {
  missing: 'missingList',
  duplicates: 'duplicatesList',
  collected: 'collectedList',
} as const

// publicOnly: other members see only public collections, with lists narrowed to the owner's share settings.
export async function profileCollections(userId: number, publicOnly = false) {
  const checklists = await UserChecklist.query()
    .where('user_id', userId)
    .if(publicOnly, (q) => q.where('visibility', 'public'))
    .preload('checklist', (q) => q.preload('category').preload('subcategory'))
  const categoryIds = checklists.map((_) => _.checklist.categoryId).filter((_) => _) as number[]
  const subcategoryIds = checklists.map((_) => _.checklist.subcategoryId) as number[]

  const categories = await Category.query()
    .whereIn('id', categoryIds)
    .preload('children', (q) =>
      q
        .preload('userChecklists', (uc) =>
          uc
            .where('user_id', userId)
            .if(publicOnly, (v) => v.where('visibility', 'public'))
            .preload('checklist')
        )
        .whereIn('id', subcategoryIds)
    )

  if (publicOnly) {
    const narrow = (uc: UserChecklist) => {
      const shared = (uc.shareLists ?? 'missing,duplicates').split(',')
      for (const [list, column] of Object.entries(LIST_COLUMNS))
        if (!shared.includes(list)) uc[column] = null
    }
    checklists.forEach(narrow)
    categories.forEach((c) => c.children.forEach((sub) => sub.userChecklists.forEach(narrow)))
  }

  return {
    checklists: UserChecklistTransformer.transform(checklists),
    categories: CategoryTransformer.transform(categories),
  }
}
