import Card from '#models/card'
import type Checklist from '#models/checklist'
import type { CardImportRow } from '#services/card_import_service'
import { cardNumberKey, validateCardImportRows } from '#services/card_import_service'
import env from '#start/env'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export type ChecklistTitleConflict = { number: string; before: string; after: string; key: string }

export class ChecklistUpdateError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly titleConflicts?: ChecklistTitleConflict[]
  ) {
    super(message)
  }
}

/** Caller holds the checklist write lock or just inserted the checklist in this transaction. */
export async function updateChecklistCards(
  trx: TransactionClientContract,
  checklist: Checklist,
  input: CardImportRow[],
  options: { replaceBases?: boolean; replaceVariants?: boolean; confirmedTitles?: string[] } = {}
) {
  validateCardImportRows(input)
  const existing = await Card.query({ client: trx }).where('checklistId', checklist.id)
  const cards = new Map<string, Card>()
  for (const card of existing) {
    const key = cardNumberKey(card.number)
    if (cards.has(key))
      throw new ChecklistUpdateError(409, `Ambiguous existing card number: ${card.number}`)
    cards.set(key, card)
  }

  const incoming = new Map(input.map((row) => [cardNumberKey(row.number), row]))
  const namedBases = new Set(input.map((row) => cardNumberKey(row.baseNumber ?? row.number)))
  const existingById = new Map(existing.map((card) => [card.id, card]))
  const removals = existing.filter((card) => {
    if (card.status === 'archived' || incoming.has(cardNumberKey(card.number))) return false
    if (!card.variant) return Boolean(options.replaceBases)
    const base = existingById.get(card.baseCardId!)
    return Boolean(options.replaceVariants && base && namedBases.has(cardNumberKey(base.number)))
  })
  const removedIds = new Set(removals.map((card) => card.id))
  if (env.get('API_CARD_CATALOG_API_KEY') && removals.length) {
    throw new ChecklistUpdateError(
      409,
      'Cards cannot be archived while the commerce catalogue is enabled'
    )
  }

  const confirmed = new Set(options.confirmedTitles)
  const conflicts: ChecklistTitleConflict[] = []
  const titleKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()
  for (const row of input) {
    const current = cards.get(cardNumberKey(row.number))
    const parentKey = row.baseNumber ? cardNumberKey(row.baseNumber) : undefined
    const parent = parentKey ? cards.get(parentKey) : undefined
    const parentInput = parentKey ? incoming.get(parentKey) : undefined
    if (
      parentKey &&
      (parentInput?.variant ||
        (!parentInput &&
          (!parent || parent.variant || parent.status === 'archived' || removedIds.has(parent.id))))
    ) {
      throw new ChecklistUpdateError(
        422,
        `Variant ${row.number} needs an active base card ${row.baseNumber}`
      )
    }
    if (
      current &&
      (Boolean(current.variant) !== Boolean(row.variant) ||
        current.baseCardId !== (parent?.id ?? null))
    ) {
      throw new ChecklistUpdateError(
        409,
        `Card ${row.number} cannot change its base or variant role`
      )
    }
    if (
      parent &&
      existing.some(
        (card) =>
          card.baseCardId === parent.id && card.variant === row.variant && card.id !== current?.id
      )
    ) {
      throw new ChecklistUpdateError(
        409,
        `Variant ${row.variant} already belongs to a different card number on base ${parent.number}`
      )
    }
    if (current && titleKey(current.name) !== titleKey(row.name)) {
      const key = JSON.stringify([current.number, current.name, row.name])
      if (!confirmed.has(key))
        conflicts.push({ number: current.number, before: current.name, after: row.name, key })
    }
  }
  if (conflicts.length)
    throw new ChecklistUpdateError(409, 'Review the card title changes', conflicts)

  // In a partial update, keep existing positions and append new cards.
  let nextOrder = existing.reduce((max, card) => Math.max(max, card.order ?? 0), -1) + 1
  for (const row of [
    ...input.filter((card) => !card.variant),
    ...input.filter((card) => card.variant),
  ]) {
    const key = cardNumberKey(row.number)
    const card = cards.get(key)
    const base = row.baseNumber ? cards.get(cardNumberKey(row.baseNumber)) : undefined
    const status =
      card?.status === 'archived'
        ? (card.statusBeforeArchive ?? (checklist.status === 'published' ? 'published' : 'draft'))
        : (card?.status ?? (checklist.status === 'published' ? 'published' : 'draft'))
    const fields = {
      name: row.name,
      type: row.type,
      section: row.section,
      variant: row.variant,
      baseCardId: base?.id ?? null,
      order: options.replaceBases ? row.order : (card?.order ?? nextOrder++),
      status,
      statusBeforeArchive: null,
    }
    const saved = card
      ? await card.merge(fields).save()
      : await Card.create(
          { ...fields, number: row.number, checklistId: checklist.id },
          { client: trx }
        )
    cards.set(key, saved)
  }
  for (const card of removals) {
    card.statusBeforeArchive = card.status === 'published' ? 'published' : 'draft'
    card.status = 'archived'
    await card.save()
  }
  checklist.totalCards = [...cards.values()].filter(
    (card) => !card.variant && card.status !== 'archived'
  ).length
}
