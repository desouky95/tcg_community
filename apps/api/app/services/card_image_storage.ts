import type { MultipartFile } from '@adonisjs/core/bodyparser'
import drive from '@adonisjs/drive/services/main'
import { randomUUID } from 'node:crypto'
import { extname } from 'node:path'

const imageMimeTypes = {
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
} as const satisfies Record<string, string>

export const cardImageExtnames = ['jpg', 'jpeg', 'png', 'webp']

/** Tracker tiles show art at about 100 CSS px; 320px covers 3x screens. */
export const CARD_THUMB_WIDTH = 320

const thumbKey = (key: string) => `${key.slice(0, -extname(key).length)}-w${CARD_THUMB_WIDTH}.webp`

// Card images live on the default drive disk (fs locally, Spaces in production) under server-made keys.
export class CardImageStorage {
  async store(checklistId: number, cardId: number, file: MultipartFile) {
    const extension = `.${file.extname?.toLowerCase()}`
    if (!(extension in imageMimeTypes)) throw new Error('Unsupported card image type')
    const key = `card-images/${checklistId}/${cardId}-${randomUUID()}${extension}`
    await file.moveToDisk(key)
    return key
  }

  stream(key: string) {
    return drive.use().getStream(key)
  }

  exists(key: string) {
    return drive.use().exists(key)
  }

  /** Key of the thumbnail, made from the original on first request and kept on the same disk. */
  async thumbnail(key: string) {
    const thumb = thumbKey(key)
    if (await drive.use().exists(thumb)) return thumb
    // Loaded on first use, so the API boots even where the native module is missing.
    const { default: sharp } = await import('sharp')
    const source = Buffer.from(await drive.use().getBytes(key))
    const bytes = await sharp(source).resize({ width: CARD_THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
    await drive.use().put(thumb, bytes, { contentType: 'image/webp' })
    return thumb
  }

  contentType(key: string) {
    return imageMimeTypes[extname(key).toLowerCase() as keyof typeof imageMimeTypes] ?? 'application/octet-stream'
  }

  async remove(key: string | null | undefined) {
    if (!key) return
    await drive.use().delete(key)
    await drive.use().delete(thumbKey(key))
  }
}

export const cardImageStorage = new CardImageStorage()
