import { BaseSeeder } from '@adonisjs/lucid/seeders'
import app from '@adonisjs/core/services/app'
import drive from '@adonisjs/drive/services/main'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { deflateSync } from 'node:zlib'
import env from '#start/env'
import Card from '#models/card'
import Checklist from '#models/checklist'

// Local test data for Collector Disk card images (run after collection_seeder):
// - gives every third card of the first checklist an image,
// - adds variants 7G (Gold) and 7g (Silver) of card 7; matching ignores case, so 7g.png cannot auto-link,
// - writes sample upload files to tmp/card-image-samples for the bulk-upload flow.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', 'postgres', 'db', 'host.docker.internal']

// 3x5 digit glyphs, one string per row.
const DIGITS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf: Buffer) => {
  let c = 0xffffffff
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

/** A 300x400 PNG tile in a colour derived from `seed`, with `label`'s digits drawn large. */
function cardPng(label: string, seed: number) {
  const width = 300
  const height = 400
  const bg = [(seed * 67) % 200 + 30, (seed * 131) % 200 + 30, (seed * 197) % 200 + 30]
  const digits = label.replace(/\D/g, '').slice(0, 4) || '0'
  const scale = 18
  const textWidth = digits.length * 4 * scale - scale
  const left = Math.floor((width - textWidth) / 2)
  const top = Math.floor((height - 5 * scale) / 2)
  const ink = (x: number, y: number) => {
    const cx = Math.floor((x - left) / scale)
    const cy = Math.floor((y - top) / scale)
    if (x < left || y < top || cy > 4 || cx >= digits.length * 4) return false
    return DIGITS[digits[Math.floor(cx / 4)]]?.[cy]?.[cx % 4] === '1'
  }
  const raw = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 3 + 1)
    for (let x = 0; x < width; x++) {
      const border = x < 8 || y < 8 || x >= width - 8 || y >= height - 8
      const color = border || ink(x, y) ? [255, 255, 255] : bg
      raw.set(color, row + 1 + x * 3)
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

export default class extends BaseSeeder {
  static environment = ['development']

  async run() {
    const host = env.get('API_DB_HOST')
    if (app.nodeEnvironment !== 'development' || !LOCAL_HOSTS.includes(host)) {
      throw new Error(`card_image_seeder is dev-only; NODE_ENV is ${app.nodeEnvironment} and API_DB_HOST is ${host}`)
    }

    const checklist = await Checklist.query()
      .whereNot('status', 'archived')
      .whereHas('cards', (q) => q.whereNot('status', 'archived'))
      .orderBy('id')
      .first()
    if (!checklist) throw new Error('No checklist with cards; run collection_seeder first')

    const base = await Card.query().where('checklistId', checklist.id).where('number', '7').whereNull('variant').first()
    for (const [number, variant] of base ? [['7G', 'Gold'], ['7g', 'Silver']] : []) {
      if (await Card.query().where('checklistId', checklist.id).where('number', number).first()) continue
      await Card.create({
        checklistId: checklist.id, number, name: base!.name, section: base!.section,
        type: base!.type, order: base!.order, status: base!.status, variant, baseCardId: base!.id,
      })
    }

    const cards = await Card.query().where('checklistId', checklist.id).whereNot('status', 'archived').orderBy('order').orderBy('id')
    let attached = 0
    for (const [index, card] of cards.entries()) {
      if (index % 3 !== 0 || card.imagePath) continue
      const key = `card-images/${checklist.id}/${card.id}-${randomUUID()}.png`
      await drive.use().put(key, cardPng(card.number, card.id))
      card.imagePath = key
      await card.save()
      attached++
    }

    const directory = app.makePath('tmp', 'card-image-samples')
    await mkdir(directory, { recursive: true })
    const withoutImage = cards.filter((card) => !card.imagePath && !card.variant).slice(0, 6)
    const samples = [
      ...withoutImage.map((card) => [`${card.number}.png`, card.number] as const),
      ['7g.png', '7'], // matches 7G and 7g: pick one in the dropdown
      ['999.png', '999'], // no such card
      ['front-scan.png', '0'], // name is not a number
    ] as const
    for (const [index, [file, label]] of samples.entries()) {
      await writeFile(`${directory}/${file}`, cardPng(label, 1000 + index))
    }

    console.log(`card_image_seeder: checklist ${checklist.id}, ${attached} images attached, samples in ${directory}`)
  }
}
