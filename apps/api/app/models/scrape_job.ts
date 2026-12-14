import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { DateTime } from 'luxon'
import type { ScrapeJobSnapshot } from '#services/scrapers/contracts'

export default class ScrapeJob extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare status: ScrapeJobSnapshot['status']

  @column()
  declare snapshot: ScrapeJobSnapshot | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
