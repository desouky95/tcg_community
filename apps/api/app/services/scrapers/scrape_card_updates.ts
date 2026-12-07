import type Checklist from '#models/checklist'
import { ChecklistUpdateError, updateChecklistCards } from '#services/checklist_card_updates'
import type { ScrapedCollection } from '#services/scrapers/contracts'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export function scrapeIsComplete(collection: ScrapedCollection) {
  return collection.advertisedCardCount === collection.cards.length && collection.skippedRows === 0
}

export async function applyScrapedCards(
  trx: TransactionClientContract,
  checklist: Checklist,
  collection: ScrapedCollection
) {
  if (checklist.status === 'archived') {
    throw new ChecklistUpdateError(409, 'The checklist is archived')
  }
  const cards = collection.cards.map((card, order) => ({
    number: card.number,
    name: card.title,
    section: card.section || null,
    type: card.type || null,
    order,
    variant: null,
    baseNumber: null,
  }))
  await updateChecklistCards(trx, checklist, cards, { replaceBases: scrapeIsComplete(collection) })
  checklist.version += 1
  await checklist.save()
}
