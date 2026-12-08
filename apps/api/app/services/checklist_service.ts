import Checklist from '#models/checklist'
import UserChecklist from '#models/user_checklist'
import { inject } from '@adonisjs/core'
import pagination from './pagination_service.ts'
import * as fs from 'node:fs'
import app from '@adonisjs/core/services/app'
import { Exception } from '@adonisjs/core/exceptions'
import { createHash } from 'node:crypto'
import drive from '@adonisjs/drive/services/main'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import ExcelJS from 'exceljs'
import { MultipartFile } from '@adonisjs/core/bodyparser'
import * as xlsx from 'xlsx'
import Card from '#models/card'
import UserChecklistCard from '#models/user_checklist_card'
import User from '#models/user'

export const checklistExportContentType =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

xlsx.set_fs(fs)
@inject()
export class ChecklistService {
  async getUserChecklists(userId: number) {
    return UserChecklist.query().preload('checklist').where('userId', userId)
  }

  async getAll() {
    const query = Checklist.query().preload('category', (q) => {
      q.preload('parent')
    })
    const result = await pagination.paginate(query)
    return result
  }

  async get(slug: string, qs: Record<string, any>) {
    const expand = qs.expand ?? ''
    const expendedFields = expand.split(',') as string[]
    const query = Checklist.query()
      .if(
        /^\d+$/.test(slug),
        (q) => q.where('id', Number(slug)),
        (q) => q.where('slug', slug)
      )

      .if(expendedFields.includes('cards'), (q) =>
        q.preload('cards', (cards) =>
          cards
            .whereNot('status', 'archived')
            .where((active) =>
              active
                .whereNull('baseCardId')
                .orWhereHas('baseCard', (base) => base.whereNot('status', 'archived'))
            )
        )
      )
      .if(expendedFields.includes('category'), (q) =>
        q.preload('category', (c) =>
          c.if(expendedFields.includes('category.parent'), (cp) => cp.preload('parent'))
        )
      )
      .if(expendedFields.includes('subcategory'), (q) => q.preload('subcategory'))
      // Summary totals for base cards, without loading every card.
      .withAggregate('cards', (q) =>
        q.whereNull('variant').whereNot('status', 'archived').sum('need_count').as('needs')
      )
      .withAggregate('cards', (q) =>
        q.whereNull('variant').whereNot('status', 'archived').sum('hold_count').as('holds')
      )
      .withAggregate('cards', (q) =>
        q.whereNull('variant').whereNot('status', 'archived').sum('offer_count').as('offers')
      )

    const result = await query.firstOrFail()
    return result
  }

  async refreshExport(checklist: Checklist) {
    if (env.get('API_DRIVE_DISK') !== 'spaces') return

    try {
      await this.download(checklist)
    } catch (err) {
      logger.error({ err, checklistId: checklist.id }, 'Could not refresh checklist export')
    }
  }

  async download(checklist: Checklist) {
    const rows = await Card.query()
      .where('checklistId', checklist.id)
      .whereNull('variant')
      .whereNot('status', 'archived')
      .orderBy('order')
      .orderBy('id')
      .select('number', 'name', 'type', 'section')
    const cards = rows.map(({ number, name, type, section }) => ({ number, name, type, section }))
    const sheetName = checklist.name
      .replace(/[\\/*?:\[\]]/g, ' ')
      .slice(0, 31)
      .trim()
      .replace(/^[\s']+|[\s']+$/g, '')
    const title = !sheetName || sheetName === 'History' ? 'Checklist' : sheetName
    const disk = env.get('API_DRIVE_DISK') === 'spaces' ? drive.use('spaces') : undefined
    // Immutable keys keep a slower export from replacing a newer card revision.
    // Same columns as the collection export, so a filled sample and an export import the same way.
    const columns = [
      { header: 'Number', key: 'number', width: 14 },
      { header: 'Name', key: 'name', width: 34 },
      { header: 'Type', key: 'type', width: 18 },
      { header: 'Section', key: 'section', width: 22 },
      { header: 'Hold', key: 'hold', width: 12 },
      { header: 'Offer', key: 'offer', width: 12 },
      { header: 'Wanted quantity', key: 'wanted', width: 18 },
    ]
    const revision = createHash('sha256')
      .update(JSON.stringify([title, cards, columns]))
      .digest('hex')
    const key = `checklist-exports/${checklist.id}/${revision}.xlsx`

    if (disk) {
      try {
        if (await disk.exists(key)) return Buffer.from(await disk.getBytes(key))
      } catch (err) {
        logger.warn({ err, checklistId: checklist.id }, 'Could not read saved checklist export')
      }
    }

    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet(title)
    worksheet.columns = columns
    worksheet.addRows(cards)
    const header = worksheet.getRow(1)
    header.font = { bold: true, color: { argb: 'FFF6F0E6' } }
    header.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF17385E' },
    }
    header.height = 24
    worksheet.views = [{ state: 'frozen', ySplit: 1 }]
    const buffer = Buffer.from(await workbook.xlsx.writeBuffer())

    await disk?.put(key, buffer, { contentType: checklistExportContentType }).catch((err) => {
      logger.warn({ err, checklistId: checklist.id }, 'Could not save checklist export')
    })
    return buffer
  }

  async import(user: User, checklist: Checklist, file: MultipartFile, treatEmptyAsMissing = false) {
    const fileName = `${Date.now()}.${file.extname}`
    await file.move(app.tmpPath('uploads'), { name: fileName })

    const filePath = app.tmpPath(`uploads/${fileName}`)
    if (!filePath) throw new Error('File not found')

    try {
      const workbook = xlsx.readFile(filePath)
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const data = xlsx.utils.sheet_to_json<string[]>(worksheet, { header: 1, range: 1 })
      const cards = await Promise.all(
        data.map(async (row) => {
          const id = row[0]
          const cardDb = await Card.findByOrFail('number', id)
          const hold = row[4]
          return {
            id,
            cardDb,
            hold: Number(hold),
          }
        })
      )

      const missingCards = cards.filter((_) => !_.hold)
      const collectedCards = cards.filter((_) => _.hold > 0)
      const duplicatesCards = cards.filter((_) => _.hold > 1)

      const userChecklist = await UserChecklist.updateOrCreate(
        {
          checklistId: checklist.id,
          userId: user.id,
        },
        {
          userId: user.id,
          checklistId: checklist.id,
          missingList: treatEmptyAsMissing ? missingCards.map((_) => _.id).join(',') : '',
          collectedList: collectedCards.map((_) => _.id).join(','),
          duplicatesList: duplicatesCards.map((_) => _.id).join(','),
        }
      )

      await UserChecklistCard.query().where('userChecklistId', userChecklist!.id).delete()

      await UserChecklistCard.createMany(
        collectedCards.map((card) => ({
          checklistId: checklist.id,
          quantity: card.hold,
          userChecklistId: userChecklist!.id,
          cardId: card.cardDb?.id!,
        }))
      )

      userChecklist.load('cards')
      return userChecklist
    } catch (error) {
      throw new Exception('Failed to parse file', { status: 400 })
    }
  }
}
