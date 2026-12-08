import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import env from '#start/env'
import XLSX from 'xlsx'
import { readFile } from 'node:fs/promises'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import UserChecklistCard from '#models/user_checklist_card'
import Checklist from '#models/checklist'
import UserChecklist from '#models/user_checklist'
import Card from '#models/card'

export type CollectionEntry = {
  cardId: number
  quantity: number
  offeredQuantity: number
  /** Omitted with `wantedQuantity`: the saved wanted count is kept. */
  wanted?: boolean
  wantedQuantity?: number
}
export class CollectionError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

export type QuantityByNumber = Map<string, number>

/** Parses the list editor's `1, 2(3)` format without silently dropping bad input. */
export function parseQuantityList(
  value: string | null | undefined,
  cards: string[]
): QuantityByNumber {
  const quantities: QuantityByNumber = new Map()
  const normalizedCards = new Map(cards.map((number) => [number.toLocaleLowerCase(), number]))
  const parts = String(value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

  for (const part of parts) {
    const match = part.match(/^(.+?)(?:\s*\((\d+)\))?$/)
    if (!match) throw new CollectionError(422, `Invalid card quantity: ${part}`)
    const submittedNumber = match[1].trim()
    const number = normalizedCards.get(submittedNumber.toLocaleLowerCase())
    const quantity = match[2] ? Number(match[2]) : 1
    if (!number) throw new CollectionError(422, `Unknown card or sticker: ${submittedNumber}`)
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000)
      throw new CollectionError(
        422,
        `Quantity for ${submittedNumber} must be a whole number between 1 and 1000`
      )
    quantities.set(number, (quantities.get(number) ?? 0) + quantity)
  }

  return quantities
}

export function serializeQuantityList(quantities: QuantityByNumber) {
  return [...quantities]
    .filter(([, quantity]) => quantity > 0)
    .map(([number, quantity]) => (quantity === 1 ? number : `${number}(${quantity})`))
    .join(',')
}

export function expandQuantityList(value: string | null | undefined) {
  const entries = String(value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  return entries.flatMap((part) => {
    const match = part.match(/^(.+?)(?:\s*\((\d+)\))?$/)
    if (!match) return []
    const quantity = match[2] ? Number(match[2]) : 1
    return Number.isSafeInteger(quantity) && quantity > 0
      ? Array(quantity).fill(match[1].trim())
      : []
  })
}

/**
 * Per-card quantities for a collection. Collections saved before per-card rows
 * existed keep their state only in the text lists, so a missing row falls back to them.
 */
export function cardQuantities(collection: {
  missingList: string | null
  collectedList: string | null
  duplicatesList: string | null
}) {
  const wanted = quantityMapFromList(collection.missingList)
  const held = quantityMapFromList(collection.collectedList)
  const offered = quantityMapFromList(collection.duplicatesList)
  return (number: string, row?: { quantity: number; offeredQuantity?: number } | null) => {
    const offeredQuantity = row?.offeredQuantity ?? offered.get(number) ?? 0
    return {
      quantity:
        row?.quantity ??
        Math.max(held.get(number) ?? 0, offeredQuantity > 0 ? offeredQuantity + 1 : 0),
      offeredQuantity,
      wantedQuantity: wanted.get(number) ?? 0,
    }
  }
}
export function quantityMapFromList(value: string | null | undefined): QuantityByNumber {
  const quantities: QuantityByNumber = new Map()
  for (const number of expandQuantityList(value))
    quantities.set(number, (quantities.get(number) ?? 0) + 1)
  return quantities
}
export async function findChecklist(id: string) {
  const query = Checklist.query()
  return (/^\d+$/.test(id) ? query.where('id', Number(id)) : query.where('slug', id)).first()
}
export async function findOwned(userId: number, checklistId: number) {
  return db.from('user_checklists').where({ user_id: userId, checklist_id: checklistId }).first()
}
export async function lockActiveChecklist(trx: TransactionClientContract, checklistId: number) {
  const checklist = await Checklist.query({ client: trx })
    .where('id', checklistId)
    .forShare()
    .first()
  if (!checklist || checklist.status === 'archived')
    throw new CollectionError(409, 'Checklist is no longer active')
  return checklist
}

export async function startCollection(
  trx: TransactionClientContract,
  userId: number,
  checklistId: number,
  requireNew = false
) {
  await lockActiveChecklist(trx, checklistId)
  const inserted = await trx
    .table('user_checklists')
    .insert({
      user_id: userId,
      checklist_id: checklistId,
      missing_list: '',
      collected_list: '',
      duplicates_list: '',
      created_at: DateTime.utc().toSQL(),
      updated_at: DateTime.utc().toSQL(),
    })
    .onConflict(['user_id', 'checklist_id'])
    .ignore()
    .returning('id')
  if (requireNew && !inserted.length)
    throw new CollectionError(409, 'Collection changed; refresh and try again')
  return trx.from('user_checklists').where({ user_id: userId, checklist_id: checklistId }).first()
}
export async function lockCollection(
  trx: TransactionClientContract,
  userId: number,
  checklistId: number,
  expectedVersion: number
) {
  await lockActiveChecklist(trx, checklistId)
  const collection = await UserChecklist.query({ client: trx })
    .where({ userId, checklistId })
    .forUpdate()
    .first()
  if (!collection) throw new CollectionError(404, 'Collection not found')
  if (collection.version !== expectedVersion)
    throw new CollectionError(409, 'Collection changed; refresh and try again')
  return collection
}
// A plain `wanted: true` keeps the saved wanted count instead of resetting it to 1; no flag keeps it as is.
function resolveWantedQuantity(entry: CollectionEntry, saved: number) {
  if (entry.wantedQuantity !== undefined) return entry.wantedQuantity
  if (entry.wanted === undefined) return saved
  return entry.wanted ? Math.max(saved, 1) : 0
}
export async function applyEntries(
  trx: TransactionClientContract,
  collection: UserChecklist,
  entries: CollectionEntry[]
) {
  if (new Set(entries.map((entry) => entry.cardId)).size !== entries.length)
    throw new CollectionError(422, 'Each card may appear only once')
  if (
    entries.some(
      (entry) =>
        !Number.isSafeInteger(entry.quantity) ||
        !Number.isSafeInteger(entry.offeredQuantity) ||
        (entry.wantedQuantity !== undefined && !Number.isSafeInteger(entry.wantedQuantity)) ||
        entry.quantity < 0 ||
        entry.offeredQuantity < 0 ||
        (entry.wantedQuantity ?? (entry.wanted ? 1 : 0)) < 0
      // ||
      // entry.offeredQuantity > entry.quantity
    )
  )
    throw new CollectionError(
      422,
      'Quantities must be whole numbers and offered quantity cannot exceed owned quantity'
    )
  if (collection.checklistId === null || collection.userId === null)
    throw new CollectionError(422, 'Collection must have an owner and checklist')
  const cards = await Card.query({ client: trx })
    .where('checklist_id', collection.checklistId)
    .whereNot('cards.status', 'archived')
    .where((query) =>
      query
        .whereNull('baseCardId')
        .orWhereHas('baseCard', (base) => base.whereNot('status', 'archived'))
    )
    .whereIn(
      'id',
      entries.map((entry) => entry.cardId)
    )
    .select('id', 'number')

  if (cards.length !== entries.length)
    throw new CollectionError(409, 'One or more cards are no longer active. Refresh and try again.')
  const numbers = new Map(cards.map((card) => [card.id, card.number as string]))
  const wanted = quantityMapFromList(collection.missingList)
  const held = quantityMapFromList(collection.collectedList)
  const offered = quantityMapFromList(collection.duplicatesList)
  for (const entry of entries) {
    const number = numbers.get(entry.cardId)!
    // A card is wanted or not: missing counts like 2(2) are not tracked.
    const wantedQuantity = Math.min(resolveWantedQuantity(entry, wanted.get(number) ?? 0), 1)
    wantedQuantity > 0 ? wanted.set(number, wantedQuantity) : wanted.delete(number)
    // The collected list holds the album copy only; spares live in the duplicates list.
    entry.quantity > 0 ? held.set(number, 1) : held.delete(number)
    entry.offeredQuantity > 0 ? offered.set(number, entry.offeredQuantity) : offered.delete(number)
    await UserChecklistCard.updateOrCreate(
      {
        userChecklistId: collection.id,
        checklistId: collection.checklistId,
        cardId: entry.cardId,
      },
      {
        quantity: entry.quantity,
        offeredQuantity: entry.offeredQuantity,
        wantedQuantity,
      },
      {
        client: trx,
      }
    )
  }
  await UserChecklist.updateOrCreate(
    {
      userId: collection.userId,
      checklistId: collection.checklistId,
    },
    {
      missingList: serializeQuantityList(wanted),
      collectedList: serializeQuantityList(held),
      duplicatesList: serializeQuantityList(offered),
      version: collection.version + 1,
    },
    { client: trx }
  )

  await recomputeCollectionCounts(trx, collection.checklistId!)
  return collection.version + 1
}
export async function setVisibility(
  trx: TransactionClientContract,
  collection: UserChecklist,
  visibility: string
) {
  const token =
    visibility === 'unlisted' ? (collection.shareToken ?? randomBytes(32).toString('hex')) : null
  await trx
    .from('user_checklists')
    .where('id', collection.id)
    .update({
      visibility,
      share_token: token,
      version: collection.version + 1,
      updated_at: DateTime.utc().toSQL(),
    })
  await recomputeCollectionCounts(trx, collection.checklistId!)
  return { visibility, shareToken: token, version: collection.version + 1 }
}
export async function recomputeCollectionCounts(
  trx: TransactionClientContract,
  checklistId: number
) {
  const collections = await trx
    .from('user_checklists as uc')
    .join('users as u', 'u.id', 'uc.user_id')
    // Totals are anonymous aggregates, so private collections count too; banned/inactive users do not.
    .where({
      'uc.checklist_id': checklistId,
      'u.status': 'active',
      'u.blocked': false,
    })
    .select('uc.missing_list', 'uc.collected_list', 'uc.duplicates_list')
  const counts = new Map<string, { need: number; hold: number; offer: number }>()
  for (const collection of collections) {
    for (const [field, kind] of [
      ['missing_list', 'need'],
      ['collected_list', 'hold'],
      ['duplicates_list', 'offer'],
    ] as const) {
      for (const number of new Set(expandQuantityList(collection[field] as string | null))) {
        const value = counts.get(number) ?? { need: 0, hold: 0, offer: 0 }
        value[kind] += 1
        counts.set(number, value)
      }
    }
  }
  const cards = await trx
    .from('cards')
    .where('checklist_id', checklistId)
    .whereNull('variant')
    .select('id', 'number')
    .orderBy('id')
  for (const card of cards) {
    const value = counts.get(card.number) ?? { need: 0, hold: 0, offer: 0 }
    await trx
      .from('cards')
      .where('id', card.id)
      .update({
        need_count: value.need,
        hold_count: value.hold,
        offer_count: value.offer,
        ratio: value.need / Math.max(value.offer, 1),
      })
  }
}
export async function recomputeForUser(trx: TransactionClientContract, userId: number) {
  const collections = await trx
    .from('user_checklists')
    .where('user_id', userId)
    .select('checklist_id')
    .orderBy('checklist_id')
  for (const collection of collections) {
    await trx.from('checklists').where('id', collection.checklist_id).forUpdate().first()
    await recomputeCollectionCounts(trx, collection.checklist_id)
  }
}
export async function previewSpreadsheet(
  file: MultipartFile,
  checklistId: number,
  treatEmptyAsMissing: boolean,
  autoWanted: boolean,
  trx?: TransactionClientContract
) {
  if (!file.isValid || !file.tmpPath) throw new CollectionError(422, 'Upload a valid spreadsheet')
  let rows: unknown[][]
  try {
    const workbook = XLSX.read(await readFile(file.tmpPath), { type: 'buffer' })
    if (!workbook.SheetNames[0]) throw new Error('Empty workbook')
    rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[workbook.SheetNames[0]], {
      header: 1,
      range: 1,
      defval: '',
    })
  } catch {
    throw new CollectionError(422, 'Could not read the spreadsheet')
  }
  const cards = await (trx ?? db)
    .from('cards')
    .where('checklist_id', checklistId)
    .whereNot('status', 'archived')
    .whereNull('variant')
    .select('id', 'number')
  const byNumber = new Map(cards.map((card) => [String(card.number).trim().toLowerCase(), card]))
  const seen = new Set<string>()
  const issues: { row: number; message: string }[] = []
  const entries: CollectionEntry[] = []
  rows.forEach((row, index) => {
    if (!row.some((cell) => String(cell).trim())) return
    const key = String(row[0] ?? '')
      .trim()
      .toLowerCase()
    const card = byNumber.get(key)
    if (!card) {
      issues.push({ row: index + 2, message: 'Card number is not in this checklist' })
      return
    }
    if (seen.has(key)) {
      issues.push({ row: index + 2, message: 'Duplicate card number' })
      return
    }
    seen.add(key)
    const raw = row[4]
    if (raw === '' || raw === null || raw === undefined) {
      if (treatEmptyAsMissing)
        entries.push({ cardId: card.id, quantity: 0, offeredQuantity: 0, wanted: true })
      return
    }
    const quantity = Number(raw)
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      issues.push({ row: index + 2, message: 'Hold must be a nonnegative whole number' })
      return
    }
    // Without an Offer cell, Hold is the copies owned (the sample file); with one, Hold is the album copy.
    const offeredValue = row[5]
    const offerGiven = !(offeredValue === '' || offeredValue === null || offeredValue === undefined)
    const offeredQuantity = offerGiven ? Number(offeredValue) : Math.max(0, quantity - 1)
    if (!Number.isSafeInteger(offeredQuantity) || offeredQuantity < 0) {
      issues.push({ row: index + 2, message: 'Offer must be a nonnegative whole number' })
      return
    }
    const owned = offerGiven ? (quantity > 0 || offeredQuantity > 0 ? 1 + offeredQuantity : 0) : quantity
    // Export writes "Wanted quantity" as a number; hand-made sheets may say yes/no.
    const wantedValue = String(row[6] ?? '')
      .trim()
      .toLowerCase()
    const flags: Record<string, number> = { yes: 1, true: 1, no: 0, false: 0 }
    const wantedQuantity = wantedValue ? (flags[wantedValue] ?? Number(wantedValue)) : undefined
    if (
      wantedQuantity !== undefined &&
      (!Number.isSafeInteger(wantedQuantity) || wantedQuantity < 0 || wantedQuantity > 1000)
    ) {
      issues.push({
        row: index + 2,
        message: 'Wanted must be yes, no or a whole number from 0 to 1000',
      })
      return
    }
    entries.push({
      cardId: card.id,
      quantity: owned,
      offeredQuantity,
      // Empty Wanted cell: a held card leaves the wanted list; an unheld one joins it only with auto-wanted on.
      wanted:
        wantedQuantity !== undefined
          ? wantedQuantity > 0
          : owned > 0 || autoWanted
            ? owned === 0
            : undefined,
      wantedQuantity,
    })
  })
  if (!entries.length && !issues.length) issues.push({ row: 0, message: 'No card rows found' })
  return { entries, issues, totalRows: rows.length }
}

export async function importPreviewToken(
  file: MultipartFile,
  userId: number,
  checklistId: number,
  version: number,
  checklistVersion: number,
  emptyAsMissing: boolean,
  autoWanted: boolean
) {
  if (!file.tmpPath) throw new CollectionError(422, 'Upload a valid spreadsheet')
  const digest = createHash('sha256')
    .update(await readFile(file.tmpPath))
    .digest('hex')
  return createHmac('sha256', env.get('API_APP_KEY').release())
    .update(`${userId}:${checklistId}:${version}:${checklistVersion}:${emptyAsMissing}:${autoWanted}:${digest}`)
    .digest('hex')
}
export function validPreviewToken(expected: string, actual: string) {
  const first = Buffer.from(expected, 'utf8')
  const second = Buffer.from(actual, 'utf8')
  return first.length === second.length && timingSafeEqual(first, second)
}
