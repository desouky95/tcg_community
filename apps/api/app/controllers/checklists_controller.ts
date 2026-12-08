import Checklist from '#models/checklist'
import Card from '#models/card'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { createChecklistValidator, updateChecklistValidator } from '#validators/checklist'
import { readChecklistWorkbook } from '#services/card_import_service'
import { ChecklistUpdateError, updateChecklistCards } from '#services/checklist_card_updates'
import { CollectionError } from '#services/collection_progress_service'
import { categoryService } from '#services/category_service'
import stringHelpers from '@adonisjs/core/helpers/string'
import { slugService } from '#services/slug_service'
import { inject } from '@adonisjs/core'
import { ChecklistService, checklistExportContentType } from '#services/checklist_service'
import { checklistCoverStorage } from '#services/checklist_cover_storage'
import { createReadStream } from 'node:fs'
import { access } from 'node:fs/promises'
import env from '#start/env'
import pagination from '#services/pagination_service'

const CHECKLIST_SORTS: Record<string, [string, 'asc' | 'desc']> = {
  newest: ['created_at', 'desc'],
  name: ['name', 'asc'],
  year_desc: ['year', 'desc'],
  year_asc: ['year', 'asc'],
  cards: ['total_cards', 'desc'],
}

@inject()
export default class ChecklistsController {
  constructor(private service: ChecklistService) {}
  async index({ response, request, auth }: HttpContext) {
    const category = request.input('category')
    const q = request.input('q')
    const params = {
      category,
      q,
    }

    // Allowlisted sorts; anything else falls back to newest. id breaks ties so pages never repeat rows.
    const [sortColumn, sortDirection] = Object.hasOwn(CHECKLIST_SORTS, request.input('sort'))
      ? CHECKLIST_SORTS[request.input('sort')]
      : CHECKLIST_SORTS.newest
    const query = Checklist.query()
      .preload('category')
      .preload('subcategory')
      .orderBy(sortColumn, sortDirection)
      .orderBy('id', 'desc')
    const type = request.input('type')
    if (type === 'card' || type === 'sticker') query.where('type', type)
    const yearFrom = Number.parseInt(request.input('year_from'), 10)
    const yearTo = Number.parseInt(request.input('year_to'), 10)
    if (Number.isInteger(yearFrom)) query.where('year', '>=', yearFrom)
    if (Number.isInteger(yearTo)) query.where('year', '<=', yearTo)
    // Admin screens list drafts too; collectors only see published checklists on published shelves.
    if (!['admin', 'super_admin'].includes(auth.user?.role ?? '')) {
      query
        .where('status', 'published')
        .whereHas('category', (cat) =>
          cat
            .where('status', 'published')
            .where((p) =>
              p.where('parent_id', -1).orWhereHas('parent', (parent) => parent.where('status', 'published'))
            )
        )
        .where((sub) =>
          sub.whereNull('subcategory_id').orWhereHas('subcategory', (s) => s.where('status', 'published'))
        )
    }
    if (params.category) {
      query.where((c) =>
        c
          .whereHas('category', (cat) =>
            cat.where('slug', category).orWhereHas('parent', (p) => p.where('slug', category))
          )
          .orWhereHas('subcategory', (sub) => sub.where('slug', category))
      )
    }

    if (params.q) {
      query.andWhere((_qs) => {
        _qs.if(params.q, (search) =>
          search.andWhereILike('name', `%${q}%`).orWhereILike('slug', `%${q}%`)
        )
      })
    }

    // Paged only when the client asks (collector home); admin screens still read the full list.
    if (request.input('page')) {
      const result = await pagination.paginate<typeof Checklist>(query, 24)
      return response.paginated(result.data, result.meta)
    }

    // shortcut: admin lists stay unpaged; page them too once admins manage thousands of checklists.
    return response.api(await query)
  }

  async show({ params, response, request }: HttpContext) {
    const id = params.id
    const qs = request.qs()
    const checklist = await this.service.get(id, qs)

    return response.api(checklist)
  }

  async cover({ params, response }: HttpContext) {
    const checklist = await Checklist.find(params.id)
    if (!checklist?.coverImagePath) {
      return response.notFound({ error: 'Checklist cover image not found.' })
    }

    const coverPath = checklistCoverStorage.path(checklist.coverImagePath)
    try {
      await access(coverPath)
    } catch {
      return response.notFound({ error: 'Checklist cover image not found.' })
    }

    response.header('Content-Type', checklistCoverStorage.contentType(checklist.coverImagePath))
    response.header('Cache-Control', 'public, max-age=31536000, immutable')
    return response.stream(createReadStream(coverPath))
  }

  async store(ctx: HttpContext) {
    const { request, response } = ctx
    const data = await request.validateUsing(createChecklistValidator)
    const file = request.file('file', {
      size: '10mb',
      extnames: ['xlsx', 'xls'],
    })
    const coverImage = request.file('coverImage', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })

    if (coverImage && !coverImage.isValid) {
      return response.unprocessableEntity({ errors: coverImage.errors })
    }

    let storedCoverImage: string | null = null
    try {
      if (file && (!file.isValid || !file.tmpPath))
        throw new CollectionError(422, 'Upload a valid checklist spreadsheet')
      const rows = file?.tmpPath ? readChecklistWorkbook(file.tmpPath) : undefined
      const category = await categoryService.findBySlug(data.categoryId)
      const slug = stringHelpers.slug(data.name)
      const checklist = await db.transaction(async (trx) => {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        const _checklist = await Checklist.create(
          {
            name: data.name,
            year: data.year as unknown as number,
            type: data.type,
            totalCards: data.totalCards,
            categoryId: category.id,
            status: 'published',
            version: 1,
            slug,
          },
          { client: trx }
        )

        if (coverImage) {
          storedCoverImage = await checklistCoverStorage.store(_checklist.id, coverImage)
          _checklist.coverImagePath = storedCoverImage
          await _checklist.save()
        }

        if (rows) {
          await updateChecklistCards(trx, _checklist, rows, {
            replaceBases: true,
            replaceVariants: true,
          })
          await _checklist.save()
        }

        return _checklist
      })

      await this.service.refreshExport(checklist)
      return response.status(201).json(checklist)
    } catch (err) {
      await checklistCoverStorage.remove(storedCoverImage).catch(console.error)
      if (err instanceof CollectionError || err instanceof ChecklistUpdateError) {
        return response.status(err.status).json({ error: { message: err.message } })
      }
      console.error('Submission error:', err)
      return response.internalServerError({
        error: 'Failed to publish checklist. Check file format.',
      })
    }
  }

  async update({ params, request, response }: HttpContext) {
    const file = request.file('file', { size: '10mb', extnames: ['xlsx', 'xls'] })
    const coverImage = request.file('coverImage', {
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png', 'webp'],
    })

    if (coverImage && !coverImage.isValid) {
      return response.unprocessableEntity({ errors: coverImage.errors })
    }

    let storedCoverImage: string | null = null
    let previousCoverImage: string | null = null
    try {
      const data = await request.validateUsing(updateChecklistValidator, {
        meta: { id: params.id },
      })
      if (file && (!file.isValid || !file.tmpPath))
        throw new CollectionError(422, 'Upload a valid checklist spreadsheet')
      const rows = file?.tmpPath ? readChecklistWorkbook(file.tmpPath) : undefined
      const category = await categoryService.findBySlug(data.categoryId)
      const result = await db.transaction(async (trx) => {
        const checklist = await Checklist.query({ client: trx })
          .where('id', params.id)
          .forUpdate()
          .firstOrFail()
        if (
          checklist.version !== data.expectedChecklistVersion ||
          checklist.status === 'archived'
        ) {
          throw new ChecklistUpdateError(409, 'Checklist changed. Reload it before saving.')
        }
        // Saving from the edit form is the Publish action: scraped drafts go live with their cards.
        const publishing = checklist.status === 'draft'
        if (publishing) checklist.status = 'published'
        if (rows)
          await updateChecklistCards(trx, checklist, rows, {
            replaceBases: data.replaceBases,
            replaceVariants: data.replaceVariants,
            confirmedTitles: data.confirmedTitles,
          })
        if (publishing)
          await Card.query({ client: trx })
            .where('checklistId', checklist.id)
            .where('status', 'draft')
            .update({ status: 'published' })
        checklist.version += 1
        const slug = stringHelpers.slug(data.name)

        await slugService.checkSlug(checklist.id, slug, Checklist)
        checklist.merge({
          name: data.name,
          year: data.year as unknown as number,
          type: data.type,
          totalCards: rows ? checklist.totalCards : data.totalCards,
          categoryId: category.parentId === -1 ? category.id : category.parentId,
          subcategoryId: category.parentId === -1 ? null : category.id,
          slug,
        })

        if (coverImage) {
          previousCoverImage = checklist.coverImagePath
          storedCoverImage = await checklistCoverStorage.store(checklist.id, coverImage)
          checklist.coverImagePath = storedCoverImage
        }
        await checklist.save()

        return checklist
      })

      if (storedCoverImage && previousCoverImage) {
        await checklistCoverStorage.remove(previousCoverImage).catch(console.error)
      }
      await this.service.refreshExport(result)
      return response.api(result)
    } catch (err) {
      await checklistCoverStorage.remove(storedCoverImage).catch(console.error)
      if (err instanceof CollectionError || err instanceof ChecklistUpdateError) {
        const titleConflicts = err instanceof ChecklistUpdateError ? err.titleConflicts : undefined
        return response.status(err.status).json({ error: { message: err.message, titleConflicts } })
      }
      console.error('Update error:', err)
      return response.internalServerError({ error: 'Failed to update checklist.' })
    }
  }

  // Reverse of publishing on save: hide the checklist and its published cards from collectors.
  async unpublish({ params, request, response }: HttpContext) {
    const result = await db.transaction(async (trx) => {
      const checklist = await Checklist.query({ client: trx })
        .where('id', params.id)
        .forUpdate()
        .firstOrFail()
      if (
        checklist.status !== 'published' ||
        Number(request.input('expectedChecklistVersion')) !== checklist.version
      )
        return null
      await Card.query({ client: trx })
        .where('checklistId', checklist.id)
        .where('status', 'published')
        .update({ status: 'draft' })
      checklist.status = 'draft'
      checklist.version += 1
      await checklist.save()
      return checklist
    })
    if (!result)
      return response.conflict({ error: { message: 'Checklist changed. Reload it before unpublishing.' } })
    return response.api(result)
  }

  async destroy({ params, response }: HttpContext) {
    const checklist = await Checklist.findOrFail(params.id)
    if (
      env.get('API_CARD_CATALOG_API_KEY') &&
      (await Card.query().where('checklistId', checklist.id).first())
    ) {
      return response.conflict({
        error: 'Cannot delete a checklist with cards while the commerce catalog is enabled',
      })
    }
    await Card.query().where('checklistId', checklist.id).delete()
    await checklist.delete()
    return response.ok({ message: 'Checklist deleted successfully' })
  }

  async download({ request, response }: HttpContext) {
    const id = request.param('id')
    const checklist = await this.service.get(id, {})
    const file = await this.service.download(checklist)

    response.header('Content-Type', checklistExportContentType)
    response.header('Content-Disposition', 'attachment; filename="report.xlsx"')
    return response.send(file)
  }
}
