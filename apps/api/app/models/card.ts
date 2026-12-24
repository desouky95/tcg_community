import { CardSchema } from '#database/schema'
import { beforeSave, belongsTo, column, computed, hasMany, hasOne, scope } from '@adonisjs/lucid/orm'
import { appUrl } from '#config/app'
import { CARD_THUMB_WIDTH } from '#services/card_image_storage'
import type { BelongsTo, HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import Checklist from '#models/checklist'
import User from './user.ts'
import { QueryScopeCallback } from '@adonisjs/lucid/types/model'
import UserChecklistCard from './user_checklist_card.ts'

export default class Card extends CardSchema {
  static baseCards = scope((query) => query.whereNull('variant'))

  @column()
  declare status: 'draft' | 'published' | 'archived'
  @column({ serializeAs: null })
  declare statusBeforeArchive: 'draft' | 'published' | null
  @column()
  declare version: number
  @column()
  declare variant: string | null
  @column()
  declare baseCardId: number | null
  @column({ serializeAs: null })
  declare imagePath: string | null

  // Public, cacheable URL; the key's random part changes on every upload, so it busts caches.
  @computed()
  get imageUrl() {
    if (!this.imagePath) return null
    const version = this.imagePath.split('/').pop()!.split('.')[0]
    return `${appUrl.replace(/\/$/, '')}/api/v1/cards/${this.id}/image?v=${version}`
  }

  /** Small WebP of the same art for grids of tiles. */
  @computed()
  get thumbnailUrl() {
    return this.imageUrl && `${this.imageUrl}&w=${CARD_THUMB_WIDTH}`
  }

  @beforeSave()
  static validateVariant(card: Card) {
    if (typeof card.variant === 'string') card.variant = card.variant.trim()
    if (typeof card.baseCardId === 'number' && card.baseCardId === card.id) {
      throw new Error('A card cannot be its own base card')
    }
  }

  @belongsTo(() => Checklist)
  declare checklist: BelongsTo<typeof Checklist>

  @belongsTo(() => Card, { foreignKey: 'baseCardId' })
  declare baseCard: BelongsTo<typeof Card>

  @hasMany(() => Card, { foreignKey: 'baseCardId' })
  declare variants: HasMany<typeof Card>

  @hasOne(() => UserChecklistCard, { foreignKey: 'cardId' })
  declare userCard: HasOne<typeof UserChecklistCard>

  static missing = scope<typeof Card, QueryScopeCallback<typeof Card>>((_query, _user: User) => {})

  static withUserCards = scope((scopeQuery, user: User, checklist: Checklist) => {
    const query = scopeQuery as any as Card
    query.preload('userCard', (q) =>
      q
        .where('checklist_id', checklist.id)
        .whereHas('userChecklist', (uc) => uc.where('user_id', user.id))
    )
  })
}
