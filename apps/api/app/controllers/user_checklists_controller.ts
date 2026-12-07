import type { HttpContext } from '@adonisjs/core/http'
import UserChecklist from '#models/user_checklist'
import { updateOrCreateUserChecklistValidator } from '#validators/user_checklist'
import {
  CollectionError,
  applyEntries,
  findChecklist,
  lockCollection,
  lockActiveChecklist,
  quantityMapFromList,
  serializeQuantityList,
  parseQuantityList,
  startCollection,
} from '#services/collection_progress_service'
import db from '@adonisjs/lucid/services/db'
import Card from '#models/card'

export default class UserChecklistsController {
  async show({ auth, params, response }: Pick<HttpContext, 'auth' | 'params' | 'response'>) {
    const checklist = await findChecklist(params.id)
    if (!checklist) return response.notFound()
    const userChecklist = await UserChecklist.query()
      .preload('cards', (cards) => cards.whereNot('cards.status', 'archived'))
      .where('userId', auth.user!.id)
      .where('checklistId', checklist.id)
      .first()
    if (!userChecklist) return response.api(null)
    const activeCards = await Card.query()
      .where('checklistId', checklist.id)
      .whereNull('variant')
      .whereNot('status', 'archived')
      .select('number')
    const active = new Set(activeCards.map((card) => card.number))
    const activeList = (value: string | null) =>
      serializeQuantityList(
        new Map([...quantityMapFromList(value)].filter(([number]) => active.has(number)))
      )
    const body = userChecklist.serialize()
    const missingList = activeList(userChecklist.missingList)
    const collectedList = activeList(userChecklist.collectedList)
    const duplicatesList = activeList(userChecklist.duplicatesList)
    return response.api({
      ...body,
      missingList,
      collectedList,
      duplicatesList,
      missingListArray: missingList.split(',').filter(Boolean),
      collectedListArray: collectedList.split(',').filter(Boolean),
      duplicateListArray: Array.isArray(body.duplicateListArray)
        ? body.duplicateListArray.filter((item: { id?: string }) => item.id && active.has(item.id))
        : [],
    })
  }

  async update({ auth, params, request, response }: HttpContext) {
    const checklist = await findChecklist(params.id)
    if (!checklist) return response.notFound()
    const data = await request.validateUsing(updateOrCreateUserChecklistValidator)
    try {
      await db.transaction(async (trx) => {
        const locked = await lockActiveChecklist(trx, checklist.id)
        if (locked.version !== data.expectedChecklistVersion) {
          throw new CollectionError(409, 'Checklist changed; refresh and try again')
        }
        const cards = await Card.query({ client: trx })
          .where('checklistId', checklist.id)
          .whereNot('status', 'archived')
          .whereNull('variant')
          .orderBy('order')
          .select('id', 'number')
        const numbers = cards.map((card) => card.number)
        const prior = await UserChecklist.query({ client: trx })
          .where({ userId: auth.user!.id, checklistId: checklist.id })
          .first()
        if ((prior?.version ?? null) !== data.expectedVersion) {
          throw new CollectionError(409, 'Collection changed; refresh and try again')
        }
        const created = prior ?? (await startCollection(trx, auth.user!.id, checklist.id, true))
        if (!created) throw new CollectionError(500, 'Could not start collection')
        const collection = await lockCollection(trx, auth.user!.id, checklist.id, created.version)
        const list = (submitted: string | undefined, saved: string | null) =>
          submitted === undefined
            ? quantityMapFromList(saved)
            : parseQuantityList(submitted, numbers)
        const wanted = list(data.missingList, collection.missingList)
        const held = list(data.collectedList, collection.collectedList)
        const offered = list(data.duplicatesList, collection.duplicatesList)
        const existing = await trx
          .from('user_checklist_cards')
          .where('user_checklist_id', collection.id)
        const entries = cards.map((card) => {
          const savedCard = existing.find((item) => item.card_id === card.id)
          const offeredQuantity = offered.get(card.number) ?? 0
          const quantity =
            held.get(card.number) ??
            (offeredQuantity ? Math.max(savedCard?.quantity ?? 0, offeredQuantity + 1) : 0)
          return {
            cardId: card.id,
            quantity,
            offeredQuantity,
            wanted: wanted.has(card.number),
            wantedQuantity: wanted.get(card.number) ?? 0,
          }
        })
        await applyEntries(trx, collection, entries)
      })
      return this.show({ auth, params, response })
    } catch (error) {
      if (error instanceof CollectionError)
        return response.status(error.status).json({ error: { message: error.message } })
      throw error
    }
  }
}
