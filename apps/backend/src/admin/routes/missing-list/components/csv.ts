export type DraftCard = { key: string; id?: string; number: string; name: string; price: string; quantity: string; active: boolean; section?: string; type?: string; include?: boolean; reserved?: number; minQuantity?: number }

// Maps header names (case-insensitive, any order) to column indexes; optional columns may be absent.
function columns(header: string[] | undefined, required: string[], optional: string[]) {
  const names = (header ?? []).map(h => h.trim().toLowerCase())
  const allowed = [...required, ...optional]
  const expected = `Expected columns: ${required.join(',')} (optional: ${optional.join(',')})`
  if (names.some((n, i) => !allowed.includes(n) || names.indexOf(n) !== i) || required.some(r => !names.includes(r))) throw new Error(expected)
  return Object.fromEntries(names.map((n, i) => [n, i])) as Record<string, number>
}

export function parseRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let field = ""; let quoted = false; let closed = false
  const input = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') { quoted = false; closed = true }
      else field += c
    } else if (c === '"' && !field && !closed) quoted = true
    else if (c === ',') { row.push(field); field = ""; closed = false }
    else if (c === '\n' || c === '\r') { if (c === '\r' && input[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = ""; closed = false }
    else if (closed || c === '"') throw new Error(`Malformed CSV near row ${rows.length + 1}`)
    else field += c
  }
  if (quoted) throw new Error(`Unclosed quote near row ${rows.length + 1}`)
  if (row.length || field) { row.push(field); rows.push(row) }
  return rows
}

export function parseCsv(text: string): DraftCard[] {
  const rows = parseRows(text)
  const col = columns(rows[0], ['number', 'name', 'price', 'quantity'], ['section', 'type'])
  const records = rows.slice(1).filter(r => r.some(v => v.trim()))
  if (!records.length) throw new Error('The file contains no cards')
  return records.map((r, i) => {
    if (r.length !== rows[0].length) throw new Error(`Row ${i + 2}: expected ${rows[0].length} columns`)
    // section and type are informational only and are not imported
    return { key: `row-${i + 2}`, number: r[col.number].trim(), name: r[col.name].trim(), price: r[col.price].trim(), quantity: r[col.quantity].trim() || '0', active: false }
  })
}

function toCsv(header: string, rows: string[][]): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`
  return [header, ...rows.map(row => row.map(quote).join(","))].join("\r\n") + "\r\n"
}
const safeText = (value: string) => /^[\s]*[=+@-]/.test(value) ? `'${value}` : value

export function serializeUpdateCsv(cards: DraftCard[]): string {
  return toCsv("variant_id,card_number,card_name,section,type,price,quantity,active",
    cards.map(card => [card.id!, safeText(card.number), safeText(card.name), safeText(card.section ?? ""), safeText(card.type ?? ""), card.price, card.quantity, String(card.active)]))
}

// Collection CSV: one row per catalog card; `include` picks which cards become variants.
export function serializeCollectionCsv(cards: DraftCard[]): string {
  return toCsv("catalog_card_id,card_number,card_name,section,type,include,price,quantity,active",
    cards.map(card => [card.id!, safeText(card.number), safeText(card.name), safeText(card.section ?? ""), safeText(card.type ?? ""), String(card.include !== false), card.price, card.quantity, String(card.active)]))
}

const bool = (value: string, name: string, row: number) => {
  const v = value.trim().toLowerCase()
  if (v !== "true" && v !== "false") throw new Error(`Row ${row}: ${name} must be true or false`)
  return v === "true"
}

// Cards missing from the file are left out of the product.
export function parseCollectionCsv(text: string, current: DraftCard[]): DraftCard[] {
  const rows = parseRows(text)
  const col = columns(rows[0], ["catalog_card_id", "price", "quantity", "active"], ["card_number", "card_name", "section", "type", "include"])
  const records = rows.slice(1).filter(row => row.some(value => value.trim()))
  if (!records.length) throw new Error("The file contains no cards")
  const byId = new Map(current.map(card => [card.id, card]))
  const edits = new Map<string, DraftCard>()
  records.forEach((row, index) => {
    if (row.length !== rows[0].length) throw new Error(`Row ${index + 2}: expected ${rows[0].length} columns`)
    const id = row[col.catalog_card_id].trim()
    const card = byId.get(id)
    if (!card || edits.has(id)) throw new Error(`Row ${index + 2}: card ID is not in this collection or is duplicated`)
    const include = col.include === undefined || !row[col.include].trim() || bool(row[col.include], "include", index + 2)
    edits.set(id, { ...card, price: row[col.price].trim(), quantity: row[col.quantity].trim() || "0", active: bool(row[col.active], "active", index + 2), include })
  })
  return current.map(card => edits.get(card.id!) ?? { ...card, include: false })
}

export function parseUpdateCsv(text: string, current: DraftCard[]): DraftCard[] {
  const rows = parseRows(text)
  const col = columns(rows[0], ["variant_id", "card_number", "card_name", "price", "quantity", "active"], ["section", "type"])
  const records = rows.slice(1).filter(row => row.some(value => value.trim()))
  if (records.length !== current.length) throw new Error(`Expected ${current.length} card rows`)
  const byId = new Map(current.map(card => [card.id, card]))
  const seen = new Set<string>()
  return records.map((row, index) => {
    if (row.length !== rows[0].length) throw new Error(`Row ${index + 2}: expected ${rows[0].length} columns`)
    const [id, price, quantity] = [col.variant_id, col.price, col.quantity].map(i => row[i].trim())
    const card = byId.get(id)
    if (!card || seen.has(id)) throw new Error(`Row ${index + 2}: unknown or duplicate variant ID`)
    const active = bool(row[col.active], "active", index + 2)
    seen.add(id)
    return { ...card, price, quantity, active }
  })
}

export function cardErrors(cards: DraftCard[], defaultPrice = '', external = false) {
  const counts = new Map<string, number>()
  cards.forEach(c => { const key = external ? c.id : c.number.trim().toLowerCase(); if (key) counts.set(key, (counts.get(key) || 0) + 1) })
  return cards.map(c => {
    if (c.include === false) return ''
    const price = c.price.trim() || defaultPrice.trim()
    const key = external ? c.id : c.number.trim().toLowerCase()
    const errors: string[] = []
    if (!c.number.trim() || !c.name.trim()) errors.push('Number and name are required')
    if (!key || (counts.get(key) || 0) > 1) errors.push('Card identity must be unique')
    if (!price || !Number.isFinite(Number(price)) || Number(price) <= 0 || !/^\d+(\.\d{1,2})?$/.test(price)) errors.push('Enter a positive price with at most two decimals')
    if (!/^\d+$/.test(c.quantity) || !Number.isSafeInteger(Number(c.quantity))) errors.push('Quantity must be a non-negative whole number')
    else if (c.active && Number(c.quantity) < (c.minQuantity ?? 0)) errors.push(`Quantity can’t go below the ${c.reserved} reserved for open orders`)
    return errors.join('; ')
  })
}

export function downloadCsv(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
