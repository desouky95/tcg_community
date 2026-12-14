import {
  scrapeJobRunner,
  UnknownScraperCollectionError,
} from '#services/scrapers/scrape_job_runner'
import { ChecklistUpdateError } from '#services/checklist_card_updates'
import vine from '@vinejs/vine'
import { startScrapeJobValidator } from '#validators/scraper'
import type { HttpContext } from '@adonisjs/core/http'

const approveScrapeValidator = vine.create({
  checklistId: vine.number().withoutDecimals().min(1).nullable(),
  expectedChecklistVersion: vine.number().withoutDecimals().min(1).optional(),
})

export default class ScrappersController {
  collections({ response }: HttpContext) {
    return response.json({
      data: scrapeJobRunner.listCollections().map(({ key, source, url, enabled, type }) => ({
        key,
        source,
        url,
        enabled,
        type,
      })),
    })
  }

  async scrapped({ response }: HttpContext) {
    const history = await scrapeJobRunner.listScrappedJobs()
    return response.json({
      data: history.filter(({ collections }) => collections.length),
    })
  }

  async history({ response }: HttpContext) {
    return response.json({
      data: await scrapeJobRunner.listScrappedJobs(),
    })
  }

  async start({ request, response }: HttpContext) {
    const { collections, urls } = await request.validateUsing(startScrapeJobValidator)

    try {
      const job = await scrapeJobRunner.enqueue(collections, urls)

      return response.status(202).json({ data: job })
    } catch (error) {
      if (error instanceof UnknownScraperCollectionError) {
        return response.status(422).json({
          error: { code: 'unknown_scraper_collection', message: error.message },
        })
      }

      throw error
    }
  }

  async approve({ params, request, response }: HttpContext) {
    const { checklistId, expectedChecklistVersion } =
      await request.validateUsing(approveScrapeValidator)
    try {
      return response.json({
        data: await scrapeJobRunner.approve(
          params.job,
          params.key,
          checklistId,
          expectedChecklistVersion
        ),
      })
    } catch (error) {
      if (error instanceof ChecklistUpdateError) {
        return response.status(error.status).json({ error: { message: error.message } })
      }
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
        return response.conflict({
          error: { message: 'The source or checklist changed during approval' },
        })
      }
      throw error
    }
  }

  async show({ params, response }: HttpContext) {
    const job = await scrapeJobRunner.find(params.jobId)
    if (!job) {
      return response.status(404).json({
        error: { code: 'scrape_job_not_found', message: 'Scrape job not found' },
      })
    }

    return response.json({ data: job })
  }
}
