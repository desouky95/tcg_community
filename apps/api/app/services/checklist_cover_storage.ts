import type { MultipartFile } from '@adonisjs/core/bodyparser'
import drive from '@adonisjs/drive/services/main'
import { randomUUID } from 'node:crypto'
import { basename, extname } from 'node:path'

const coverMimeTypes = {
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
} as const satisfies Record<string, string>

// Covers live on the default drive disk (fs locally, Spaces when API_DRIVE_DISK=spaces). The DB keeps the bare
// file name; the key adds the folder, which matches where fs covers were already stored.
export class ChecklistCoverStorage {
  async store(checklistId: number, file: MultipartFile) {
    if (!file.isValid) {
      throw new Error(file.errors.map((error) => error.message).join(', '))
    }

    const extension = `.${file.extname?.toLowerCase()}`
    if (!(extension in coverMimeTypes)) {
      throw new Error('Unsupported checklist cover image type')
    }

    const fileName = `${checklistId}-${randomUUID()}${extension}`
    await file.moveToDisk(this.key(fileName))
    return fileName
  }

  private key(fileName: string) {
    if (basename(fileName) !== fileName) {
      throw new Error('Invalid checklist cover image path')
    }
    return `checklist-covers/${fileName}`
  }

  exists(fileName: string) {
    return drive.use().exists(this.key(fileName))
  }

  stream(fileName: string) {
    return drive.use().getStream(this.key(fileName))
  }

  contentType(fileName: string) {
    const extension = extname(fileName).toLowerCase()
    return coverMimeTypes[extension as keyof typeof coverMimeTypes] ?? 'application/octet-stream'
  }

  async remove(fileName: string | null | undefined) {
    if (fileName) await drive.use().delete(this.key(fileName))
  }
}

export const checklistCoverStorage = new ChecklistCoverStorage()
