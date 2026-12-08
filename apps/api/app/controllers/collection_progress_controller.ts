import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import ExcelJS from 'exceljs'
import { DateTime } from 'luxon'
import Checklist from '#models/checklist'
import Card from '#models/card'
import UserChecklist from '#models/user_checklist'
import {
  collectionBatchValidator,
  collectionVisibilityValidator,
  collectionResetValidator,
  collectionImportValidator,
  collectionSettingsValidator,
} from '#validators/collection'
import {
  CollectionError,
  applyEntries,
  findChecklist,
  lockCollection,
  lockActiveChecklist,
  previewSpreadsheet,
  setVisibility,
  startCollection,
  recomputeCollectionCounts,
  importPreviewToken,
  validPreviewToken,
  expandQuantityList,
  serializeQuantityList,
  quantityMapFromList,
  cardQuantities,
} from '#services/collection_progress_service'

const collectionSettings = (collection: UserChecklist) => ({
  autoWanted: collection.autoWanted,
  shareLists: collection.shareLists.split(','),
  shareMissingMode: collection.shareMissingMode,
})

export default class CollectionProgressController {
  private async run(ctx: HttpContext, fn: () => Promise<unknown>) {
    try {
      return await fn()
    } catch (error) {
      if (error instanceof CollectionError)
        return ctx.response
          .status(error.status)
          .json({ error: { code: 'collection_error', message: error.message } })
      throw error
    }
  }
  private async checklist(id: string) {
    const checklist = await findChecklist(id)
    if (!checklist) throw new CollectionError(404, 'Checklist not found')
    return checklist
  }
  async dashboard(ctx: HttpContext) {
    const collections = await db
      .from('user_checklists as uc')
      .join('checklists as c', 'c.id', 'uc.checklist_id')
      .where('uc.user_id', ctx.auth.user!.id)
      .whereNot('c.status', 'archived')
      .select(
        'uc.id',
        'uc.version',
        'uc.visibility',
        'uc.missing_list',
        'uc.collected_list',
        'uc.duplicates_list',
        'c.id as checklist_id',
        'c.slug',
        'c.name',
        'c.total_cards'
      )
      .orderBy('uc.updated_at', 'desc')
    const bases = new Map<number, Set<string>>()
    const activeCards = await Card.query()
      .whereIn(
        'checklistId',
        collections.map((row) => row.checklist_id)
      )
      .whereNull('variant')
      .whereNot('status', 'archived')
      .select('checklistId', 'number')
    for (const card of activeCards) {
      if (card.checklistId === null) continue
      const numbers = bases.get(card.checklistId) ?? new Set<string>()
      numbers.add(card.number)
      bases.set(card.checklistId, numbers)
    }
    const count = (id: number, value: string | null) =>
      [...quantityMapFromList(value).keys()].filter((number) => bases.get(id)?.has(number)).length
    return ctx.response.json({
      data: collections.map((row) => ({
        id: row.id,
        slug: row.slug ?? String(row.checklist_id),
        name: row.name,
        totalCards: bases.get(row.checklist_id)?.size ?? 0,
        owned: count(row.checklist_id, row.collected_list),
        wanted: count(row.checklist_id, row.missing_list),
        offered: count(row.checklist_id, row.duplicates_list),
        visibility: row.visibility,
        version: row.version,
      })),
    })
  }
  async start(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const checklist = await this.checklist(ctx.params.id)
      const collection = await db.transaction((trx) =>
        startCollection(trx, ctx.auth.user!.id, checklist.id)
      )
      return ctx.response.json({ data: collection })
    })
  }
  async details(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const checklist = /^\d+$/.test(ctx.params.id)
        ? await Checklist.find(Number(ctx.params.id))
        : await Checklist.findBy('slug', ctx.params.id)
      if (!checklist) throw new CollectionError(404, 'Checklist not found')
      const collection = await UserChecklist.query()
        .where('userId', ctx.auth.user!.id)
        .where('checklistId', checklist.id)
        .preload('userCards')
        .first()
      if (!collection) throw new CollectionError(404, 'Collection not found')
      await checklist.load('cards', (cards) =>
        cards.whereNull('variant').whereNot('status', 'archived').orderBy('order').orderBy('id')
      )
      const progressByCardId = new Map(
        collection.userCards
          .filter((progress) => progress.cardId !== null)
          .map((progress) => [progress.cardId, progress])
      )
      const quantities = cardQuantities(collection)
      const entries = checklist.cards.map((card) => {
        const { quantity, offeredQuantity, wantedQuantity } = quantities(
          card.number,
          progressByCardId.get(card.id)
        )
        return {
          cardId: card.id,
          number: card.number,
          name: card.name,
          quantity,
          offeredQuantity,
          wanted: wantedQuantity > 0,
          wantedQuantity,
        }
      })
      return ctx.response.json({
        data: {
          id: collection.id,
          checklistId: checklist.id,
          version: collection.version,
          visibility: collection.visibility,
          shareToken: collection.shareToken,
          ...collectionSettings(collection),
          missingList: serializeQuantityList(
            new Map(entries.map((entry) => [entry.number, entry.wantedQuantity]))
          ),
          entries,
        },
      })
    })
  }
  async batch(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const input = await ctx.request.validateUsing(collectionBatchValidator)
      const checklist = await this.checklist(ctx.params.id)
      const version = await db.transaction(async (trx) => {
        const collection = await lockCollection(
          trx,
          ctx.auth.user!.id,
          checklist.id,
          input.expectedVersion
        )
        return applyEntries(trx, collection, input.entries)
      })
      return ctx.response.json({ data: { version } })
    })
  }
  // Settings are not progress, so they neither need nor bump the collection version.
  async settings(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const checklist = await this.checklist(ctx.params.id)
      const collection = await UserChecklist.query()
        .where({ userId: ctx.auth.user!.id, checklistId: checklist.id })
        .first()
      if (!collection) throw new CollectionError(404, 'Collection not found')
      if (ctx.request.method() === 'PUT') {
        const input = await ctx.request.validateUsing(collectionSettingsValidator)
        collection.merge({
          autoWanted: input.autoWanted ?? collection.autoWanted,
          shareLists: input.shareLists?.join(',') ?? collection.shareLists,
          shareMissingMode: input.shareMissingMode ?? collection.shareMissingMode,
        })
        await collection.save()
      }
      return ctx.response.json({ data: collectionSettings(collection) })
    })
  }
  async visibility(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const input = await ctx.request.validateUsing(collectionVisibilityValidator)
      const checklist = await this.checklist(ctx.params.id)
      const result = await db.transaction(async (trx) =>
        setVisibility(
          trx,
          await lockCollection(trx, ctx.auth.user!.id, checklist.id, input.expectedVersion),
          input.visibility
        )
      )
      return ctx.response.json({ data: result })
    })
  }
  async reset(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const input = await ctx.request.validateUsing(collectionResetValidator)
      if (input.confirmation !== 'RESET') throw new CollectionError(422, 'Type RESET to confirm')
      const checklist = await this.checklist(ctx.params.id)
      await db.transaction(async (trx) => {
        const collection = await lockCollection(
          trx,
          ctx.auth.user!.id,
          checklist.id,
          input.expectedVersion
        )
        await trx.table('collection_audits').insert({
          user_id: ctx.auth.user!.id,
          checklist_id: checklist.id,
          action: 'reset',
          version: collection.version,
          created_at: DateTime.utc().toSQL(),
        })
        await trx.from('user_checklists').where('id', collection.id).delete()
        await recomputeCollectionCounts(trx, checklist.id)
      })
      return ctx.response.json({ data: { removed: true } })
    })
  }
  async preview(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const input = await ctx.request.validateUsing(collectionImportValidator)
      const checklist = await this.checklist(ctx.params.id)
      const data = await db.transaction(async (trx) => {
        const locked = await lockActiveChecklist(trx, checklist.id)
        const collection = await UserChecklist.query({ client: trx })
          .where({ userId: ctx.auth.user!.id, checklistId: locked.id })
          .first()
        if (!collection) throw new CollectionError(404, 'Collection not found')
        const result = await previewSpreadsheet(
          input.file,
          locked.id,
          input.treatEmptyAsMissing ?? false,
          collection.autoWanted,
          trx
        )
        const previewToken = await importPreviewToken(
          input.file,
          ctx.auth.user!.id,
          locked.id,
          collection.version,
          locked.version,
          input.treatEmptyAsMissing ?? false,
          collection.autoWanted
        )
        return { ...result, version: collection.version, previewToken }
      })
      return ctx.response.json({ data })
    })
  }
  async commit(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const input = await ctx.request.validateUsing(collectionImportValidator)
      if (!input.expectedVersion || !input.previewToken)
        throw new CollectionError(422, 'A preview is required')
      const checklist = await this.checklist(ctx.params.id)
      const result = await db.transaction(async (trx) => {
        const locked = await lockActiveChecklist(trx, checklist.id)
        const collection = await lockCollection(
          trx,
          ctx.auth.user!.id,
          locked.id,
          input.expectedVersion!
        )
        const expectedToken = await importPreviewToken(
          input.file,
          ctx.auth.user!.id,
          locked.id,
          collection.version,
          locked.version,
          input.treatEmptyAsMissing ?? false,
          collection.autoWanted
        )
        if (!validPreviewToken(expectedToken, input.previewToken!)) {
          throw new CollectionError(409, 'The file or checklist changed. Run the preview again.')
        }
        const preview = await previewSpreadsheet(
          input.file,
          locked.id,
          input.treatEmptyAsMissing ?? false,
          collection.autoWanted,
          trx
        )
        if (preview.issues.length) return { issues: preview.issues }
        const version = await applyEntries(trx, collection, preview.entries)
        const [audit] = await trx
          .table('collection_audits')
          .insert({
            user_id: ctx.auth.user!.id,
            checklist_id: checklist.id,
            action: 'import',
            version,
            created_at: DateTime.utc().toSQL(),
          })
          .returning('id')
        return {
          version,
          imported: preview.entries.length,
          auditId: typeof audit === 'object' ? audit.id : audit,
        }
      })
      if (result.issues)
        return ctx.response.status(422).json({
          error: {
            code: 'import_invalid',
            message: 'Fix the invalid rows',
            details: result.issues,
          },
        })
      return ctx.response.json({ data: result })
    })
  }
  async export(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const checklist = await this.checklist(ctx.params.id)
      const snapshot = await db.transaction(async (trx) => {
        const collection = await trx
          .from('user_checklists')
          .where({ user_id: ctx.auth.user!.id, checklist_id: checklist.id })
          .forUpdate()
          .first()
        if (!collection) throw new CollectionError(404, 'Collection not found')
        const cards = await trx
          .from('cards')
          .where('cards.checklist_id', checklist.id)
          .whereNull('cards.variant')
          .whereNot('cards.status', 'archived')
          .leftJoin('user_checklist_cards as uc', (join) =>
            join
              .on('uc.card_id', '=', 'cards.id')
              .andOnVal('uc.user_checklist_id', '=', collection.id)
          )
          .select(
            'cards.number',
            'cards.name',
            'cards.type',
            'cards.section',
            'uc.quantity',
            'uc.offered_quantity',
            'uc.wanted_quantity'
          )
          .orderBy('cards.order')
        return { collection, cards }
      })
      const { collection, cards } = snapshot
      const quantities = (value: string | null) => {
        const result = new Map<string, number>()
        for (const number of expandQuantityList(value))
          result.set(number, (result.get(number) ?? 0) + 1)
        return result
      }
      const wanted = quantities(collection.missing_list)
      const held = quantities(collection.collected_list)
      const offered = quantities(collection.duplicates_list)
      const workbook = new ExcelJS.Workbook()
      const sheet = workbook.addWorksheet('Collection')
      sheet.columns = [
        { header: 'Number', key: 'number' },
        { header: 'Name', key: 'name' },
        { header: 'Type', key: 'type' },
        { header: 'Section', key: 'section' },
        { header: 'Hold', key: 'quantity' },
        { header: 'Offer', key: 'offer' },
        { header: 'Wanted quantity', key: 'wanted' },
      ]
      cards.forEach((card) =>
        sheet.addRow({
          ...card,
          // Hold is the album copy (0 or 1); Offer counts the spares on top of it.
          quantity:
            (card.quantity ?? Math.max(held.get(card.number) ?? 0, offered.get(card.number) ?? 0)) > 0
              ? 1
              : 0,
          offer: card.offered_quantity ?? offered.get(card.number) ?? 0,
          wanted: wanted.get(card.number) ?? 0,
        })
      )
      const info = workbook.addWorksheet('Metadata')
      info.addRow(['Checklist', checklist.name])
      info.addRow(['Version', collection.version])
      const buffer = await workbook.xlsx.writeBuffer()
      ctx.response.header(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      )
      ctx.response.header('Content-Disposition', 'attachment; filename="collection.xlsx"')
      ctx.response.header('Cache-Control', 'no-store')
      return ctx.response.send(Buffer.from(buffer))
    })
  }
  async sharedView(ctx: HttpContext) {
    return this.publicView(ctx)
  }
  async legacyImport(ctx: HttpContext) {
    return this.commit(ctx)
  }
  async publicView(ctx: HttpContext) {
    return this.run(ctx, async () => {
      const query = db
        .from('user_checklists as uc')
        .join('users as u', 'u.id', 'uc.user_id')
        .join('checklists as c', 'c.id', 'uc.checklist_id')
        .where('u.status', 'active')
        .where('u.blocked', false)
      if (ctx.params.token) {
        if (!/^[a-f0-9]{64}$/.test(ctx.params.token))
          throw new CollectionError(404, 'Collection not found')
        query.where('uc.visibility', 'unlisted').where('uc.share_token', ctx.params.token)
      } else {
        if (!/^\d+$/.test(ctx.params.userId)) throw new CollectionError(404, 'Collection not found')
        const checklist = await this.checklist(ctx.params.checklistId)
        query
          .where('uc.visibility', 'public')
          .where('uc.user_id', ctx.params.userId)
          .where('uc.checklist_id', checklist.id)
      }
      const collection = await query
        .select(
          'uc.id',
          'uc.checklist_id',
          'uc.missing_list',
          'uc.duplicates_list',
          'uc.collected_list',
          'uc.share_lists',
          'uc.share_missing_mode',
          'u.username',
          'u.privacy_preferences',
          'c.name as checklist_name'
        )
        .first()
      if (!collection) throw new CollectionError(404, 'Collection not found')
      const privacy = JSON.parse(collection.privacy_preferences ?? '{}') as {
        showProfile?: boolean
        showCollection?: boolean
      }
      if (privacy.showProfile === false || privacy.showCollection === false)
        throw new CollectionError(404, 'Collection not found')
      // Catalogue order is authoritative; card numbers can be non-numeric or out of sequence.
      const cards = await db
        .from('cards')
        .where('checklist_id', collection.checklist_id)
        .whereNull('variant')
        .whereNot('status', 'archived')
        .select('id', 'number', 'name')
        .orderBy('order')
        .orderBy('id')
      // Lists are rewritten on every save/import, so they are the source of truth for public totals.
      const quantities = (value: string | null) => {
        const result = new Map<string, number>()
        for (const number of expandQuantityList(value))
          result.set(number, (result.get(number) ?? 0) + 1)
        return result
      }
      // The owner's saved share settings decide what is shown; a link's `lists` can only narrow
      // them, so editing the URL never reveals a section or missing mode the owner did not pick.
      const qs = ctx.request.qs()
      const allowed = String(collection.share_lists ?? 'missing,duplicates').split(',')
      const requested = typeof qs.lists === 'string' ? qs.lists.split(',') : allowed
      const lists = new Set(allowed.filter((list) => requested.includes(list)))
      const unownedAsMissing = collection.share_missing_mode === 'unowned'
      const missingCounts = quantities(collection.missing_list)
      const duplicateCounts = quantities(collection.duplicates_list)
      const heldCounts = quantities(collection.collected_list)
      const missing = !lists.has('missing')
        ? []
        : cards.flatMap((card) => {
            const wanted = missingCounts.get(card.number) ?? 0
            const held = Math.max(
              heldCounts.get(card.number) ?? 0,
              duplicateCounts.has(card.number) ? 1 : 0
            )
            const quantity = unownedAsMissing && held === 0 ? Math.max(wanted, 1) : wanted
            return quantity > 0 ? [{ ...card, quantity }] : []
          })
      const duplicates = !lists.has('duplicates')
        ? []
        : cards.flatMap((card) => {
            const quantity = duplicateCounts.get(card.number) ?? 0
            return quantity > 0 ? [{ ...card, quantity }] : []
          })
      return ctx.response.json({
        data: {
          checklistId: collection.checklist_id,
          checklistName: collection.checklist_name,
          username: collection.username,
          lists: ['missing', 'duplicates'].filter((list) => lists.has(list)),
          missingMode: unownedAsMissing ? 'unowned' : 'wanted',
          missing,
          duplicates,
        },
      })
    })
  }
}
