import XLSX from 'xlsx'
import { CollectionError } from '#services/collection_progress_service'

export type CardImportRow = {
  number: string
  name: string
  type: string | null
  section: string | null
  variant: string | null
  baseNumber: string | null
  order: number
}

const aliases = {
  number: ['number', 'card_number', '#'],
  name: ['name', 'card_name', 'title', 'card_title'],
  type: ['type', 'card_type', 'rarity'],
  section: ['section', 'set_section', 'subset'],
  variant: ['variant', 'variation'],
  baseNumber: ['base_number', 'base_card_number', 'parent_number'],
} as const

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[\s_]/g, '')
}

function getValue(row: Record<string, unknown>, keys: readonly string[]) {
  const normalizedKeys = new Set(keys.map(normalizeHeader))
  const key = Object.keys(row).find((candidate) => normalizedKeys.has(normalizeHeader(candidate)))
  if (!key || row[key] === null || row[key] === undefined) return null
  const value = String(row[key]).trim()
  return value || null
}

export function parseCardImportRows(rows: Record<string, unknown>[]): CardImportRow[] {
  const parsed = rows.map((row, index) => ({
    number: getValue(row, aliases.number) ?? '',
    name: getValue(row, aliases.name) ?? '',
    type: getValue(row, aliases.type),
    section: getValue(row, aliases.section),
    variant: getValue(row, aliases.variant),
    baseNumber: getValue(row, aliases.baseNumber),
    order: index,
  }))

  validateCardImportRows(parsed)
  return parsed
}

export const cardNumberKey = (number: string) => number.trim().toLowerCase()

export function validateCardImportRows(parsed: CardImportRow[]) {
  if (!parsed.length) throw new CollectionError(422, 'The checklist has no card rows')
  const numbers = new Set<string>()
  for (const row of parsed) {
    if (!row.number)
      throw new CollectionError(422, `Card number is required at row ${row.order + 2}`)
    if (!row.name) throw new CollectionError(422, `Card name is required at row ${row.order + 2}`)
    if (/[,]|\(\d+\)$/.test(row.number))
      throw new CollectionError(422, `Unsupported card number: ${row.number}`)
    const number = cardNumberKey(row.number)
    if (numbers.has(number)) throw new CollectionError(422, `Duplicate card number: ${row.number}`)
    numbers.add(number)

    if (row.variant && !row.baseNumber) {
      throw new CollectionError(422, `Variant ${row.number} requires base_number`)
    }
    if (!row.variant && row.baseNumber) {
      throw new CollectionError(422, `Card ${row.number} has base_number but no variant`)
    }
  }

  const variantKeys = new Set<string>()
  for (const row of parsed) {
    if (!row.baseNumber) continue
    const key = JSON.stringify([cardNumberKey(row.baseNumber), row.variant])
    if (variantKeys.has(key)) {
      throw new CollectionError(
        422,
        `Duplicate variant ${row.variant} for base card ${row.baseNumber}`
      )
    }
    variantKeys.add(key)
  }
}

export function readChecklistWorkbook(path: string) {
  try {
    const workbook = XLSX.readFile(path, { cellDates: true, cellNF: true })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    if (!sheet?.['!ref']) throw new CollectionError(422, 'The checklist has no card rows')
    const range = XLSX.utils.decode_range(sheet['!ref'])
    const numberHeaders = new Set([...aliases.number, ...aliases.baseNumber].map(normalizeHeader))
    for (let column = range.s.c; column <= range.e.c; column++) {
      const header = sheet[XLSX.utils.encode_cell({ r: range.s.r, c: column })]
      if (!numberHeaders.has(normalizeHeader(String(header?.v ?? '')))) continue
      for (let row = range.s.r + 1; row <= range.e.r; row++) {
        const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })]
        if (cell?.t === 'd' || (cell?.z && XLSX.SSF.is_date(cell.z))) {
          throw new CollectionError(422, `Card number is formatted as a date at row ${row + 1}`)
        }
      }
    }
    return parseCardImportRows(
      XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { raw: false })
    )
  } catch (error) {
    if (error instanceof CollectionError) throw error
    throw new CollectionError(422, 'Could not read the checklist spreadsheet')
  }
}
