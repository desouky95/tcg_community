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
  async filterCards(slug: string, qs: Record<string, string>, user: User) {
    const isAdmin = user.role === 'admin' || user.role === 'super_admin'
    const isId = /^\d+$/.test(slug)
    const checklist = await Checklist.query()
      .where(isId ? 'id' : 'slug', isId ? Number(slug) : slug)
      .if(!isAdmin, (query) => query.whereNot('status', 'archived'))
      .firstOrFail()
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
    query.apply((s) => s.withUserCards(user, checklist))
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
      UserChecklist.query().where('userId', user.id).where('checklistId', checklist.id).first(),
    ])
    if (collection) {
      const quantities = cardQuantities(collection)
      for (const card of cards) {
        // Lists are keyed by printed number, so they describe base cards only.
        if (card.userCard || card.variant) continue
        const { quantity, wantedQuantity } = quantities(card.number)
        if (quantity > 0 || wantedQuantity > 0)
          card.$setRelated('userCard', new UserChecklistCard().merge({ quantity, wantedQuantity }))
      }
    }
    return { cards, filters, tracking: Boolean(collection) }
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
