import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { ScrapeArtifactData } from '#services/scrapers/contracts'

export default class ScrapeArtifact extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare artifact: ScrapeArtifactData
}
