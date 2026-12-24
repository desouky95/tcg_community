import Card from '#models/card'
import Checklist from '#models/checklist'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import filtering from './filtering_service.ts'
import type User from '#models/user'
import UserChecklist from '#models/user_checklist'
import UserChecklistCard from '#models/user_checklist_card'
import { cardQuantities } from '#services/collection_progress_service'

type FilterItem = {
  name: string
  type: 'select' | 'checkbox'
  display: string
  options: FilterOption[]
}
type FilterOption = {
  value: string
  display: string
}
export class CardService {
  async filterCards(slug: string, qs: Record<string, string>, user?: User) {
    const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'
    const checklist = await this.findChecklist(slug, isAdmin, !user)
    const catalogue = Card.query()
      .where('checklistId', checklist.id)
      .if(!isAdmin, (query) =>
        query
          .whereNot('status', 'archived')
          .where((cards) =>
            cards
              .whereNull('baseCardId')
              .orWhereHas('baseCard', (base) => base.whereNot('status', 'archived'))
          )
      )
    const query = catalogue.clone()
    // Every role can keep a collection, so the signed-in user's own quantities always attach.
    if (user) query.apply((s) => s.withUserCards(user, checklist))
    const filtered = filtering.filter<typeof Card>(query, {
      defaultSearch: 'name',
      defaultSortDirection: 'asc',
      defaultSortField: 'order',
      qs,
      searchFields: ['number', 'name', 'type', 'section'],
      filterFields: ['type', 'section', 'name'],
      sortFields: ['number', 'order', 'needCount', 'holdCount', 'offerCount'],
      user,
    })

    const [cards, filters, collection] = await Promise.all([
      filtered,
      this.getFiltersOptions(catalogue),
      user
        ? UserChecklist.query().where('userId', user.id).where('checklistId', checklist.id).first()
        : null,
    ])
    if (collection) this.attachListQuantities(cards, collection)
    return { cards, filters, tracking: Boolean(collection) }
  }

  private findChecklist(slug: string, isAdmin: boolean, guest: boolean) {
    const isId = /^\d+$/.test(slug)
    return Checklist.query()
      .where(isId ? 'id' : 'slug', isId ? Number(slug) : slug)
      .if(!isAdmin, (query) => query.whereNot('status', 'archived'))
      .if(guest, (query) => query.where('status', 'published'))
      .firstOrFail()
  }

  private attachListQuantities(cards: Iterable<Card>, collection: UserChecklist) {
    const quantities = cardQuantities(collection)
    for (const card of cards) {
      // Lists are keyed by printed number, so they describe base cards only.
      if (card.userCard || card.variant) continue
      const { quantity, wantedQuantity } = quantities(card.number)
      if (quantity > 0 || wantedQuantity > 0)
        card.$setRelated('userCard', new UserChecklistCard().merge({ quantity, wantedQuantity }))
    }
  }

  private async getFiltersOptions(query: ModelQueryBuilderContract<typeof Card, Card>) {
    const types = await query
      .clone()
      .groupBy('type')
      .select('type as value')
      .pojo<{ value: string }>()
    const sections = await query
      .clone()
      .groupBy('section')
      .select('section as value')
      .pojo<{ value: string }>()

    const map = (val: { value: string }) => ({ value: val.value, display: val.value })
    const filters = [
      {
        name: 'type',
        display: 'Type',
        type: 'select',
        options: types.map(map),
      },
      {
        name: 'section',
        display: 'Section',
        type: 'select',
        options: sections.map(map),
      },
    ] as FilterItem[]

    return filters
  }
}
