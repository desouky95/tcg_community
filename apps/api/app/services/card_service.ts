import Card from '#models/card'
import Checklist from '#models/checklist'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import filtering from './filtering_service.ts'
import type User from '#models/user'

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
      .if(!isAdmin, (query) => query.whereNot('status', 'archived'))
    const query = catalogue.clone()
    if (!isAdmin) query.apply((s) => s.withUserCards(user, checklist))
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

    const [cards, filters] = await Promise.all([filtered, this.getFiltersOptions(catalogue)])
    return { cards, filters }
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
