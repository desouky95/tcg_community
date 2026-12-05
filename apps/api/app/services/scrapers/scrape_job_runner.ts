import scrapersConfig from '#config/scrapers'
import Card from '#models/card'
import Checklist from '#models/checklist'
import {
  collectionKey,
  scrapeJobId,
  type ScrapeJobResult,
  type ScrapeJobSnapshot,
  type ScraperCollectionConfig,
  type ScrapedCollection,
} from '#services/scrapers/contracts'
import LastStickerScraper from '#services/scrapers/laststicker_scraper'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import { randomUUID } from 'node:crypto'
import { readdirSync } from 'node:fs'
import { glob, mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export class UnknownScraperCollectionError extends Error { }

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown scraper failure'
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

class ScrapeJobRunner {
  readonly #jobs = new Map<string, ScrapeJobSnapshot>()
  readonly #jobCollections = new Map<string, readonly ScraperCollectionConfig[]>()
  readonly #pending: string[] = []
  #draining = false
  #lastRequestAt = 0

  listCollections(): readonly ScraperCollectionConfig[] {
    return scrapersConfig.collections
  }

  async listScrappedJobs() {
    const relativeDirectory = join(scrapersConfig.outputDirectory)
    const directory = app.tmpPath(relativeDirectory)

    const jobs = await readdir(directory, { withFileTypes: true }).catch((error: unknown) => {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return []
      throw error
    })
    const jobsWithCollections = []
    for (const job of jobs) {
      const collections = []
      for await (const collection of glob(join(directory, job.name, '*.json'), { withFileTypes: true })) {
        const content = JSON.parse(
          await readFile(join(directory, job.name, collection.name), 'utf-8')
        )
        delete content.cards
        collections.push({
          name: collection.name,
          content,
        })
      }
      jobsWithCollections.push({ job, collections })
    }
    return jobsWithCollections
  }

  listJobs() {
    const relativeDirectory = join(scrapersConfig.outputDirectory)
    const directory = app.tmpPath(relativeDirectory)

    const jobs = readdirSync(directory, { recursive: true, withFileTypes: true })

    return jobs
  }

  enqueue(
    requestedCollections?: readonly string[],
    requestedUrls?: readonly string[]
  ): ScrapeJobSnapshot {
    const collections = requestedUrls?.length
      ? requestedUrls.map((url) => {
          const parsed = new URL(url)
          const segments = parsed.pathname.split('/').filter(Boolean)
          if (
            parsed.protocol !== 'https:' ||
            parsed.hostname !== 'www.laststicker.com' ||
            segments.length < 2 ||
            segments[0] !== 'cards'
          ) {
            throw new UnknownScraperCollectionError(`Unsupported scraper URL: ${url}`)
          }
          const slug = segments
            .at(-1)!
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
          if (!slug) throw new UnknownScraperCollectionError(`Unsupported scraper URL: ${url}`)
          const key = collectionKey(slug)
          return {
            source: 'laststicker',
            key,
            enabled: true,
            url: parsed.toString(),
            request: scrapersConfig.collections[0]!.request,
          } satisfies ScraperCollectionConfig
        })
      : this.#resolveCollections(requestedCollections)
    const id = scrapeJobId(randomUUID())
    const job = {
      id,
      collections: collections.map(({ key }) => key),
      createdAt: new Date().toISOString(),
      status: 'queued',
    } as const satisfies ScrapeJobSnapshot

    this.#jobs.set(id, job)
    this.#jobCollections.set(id, collections)
    this.#pending.push(id)
    queueMicrotask(() => void this.#drain())

    return job
  }

  find(id: string): ScrapeJobSnapshot | undefined {
    return this.#jobs.get(id)
  }

  #resolveCollections(requested?: readonly string[]): readonly ScraperCollectionConfig[] {
    const enabledCollections = scrapersConfig.collections.filter(({ enabled }) => enabled)
    if (!requested?.length) return enabledCollections

    const requestedKeys = new Set(requested.map(collectionKey))
    const selected = enabledCollections.filter(({ key }) => requestedKeys.has(key))
    const missing = [...requestedKeys].filter((key) => !selected.some((item) => item.key === key))

    if (missing.length > 0) {
      throw new UnknownScraperCollectionError(
        `Unknown or disabled scraper collections: ${missing.join(', ')}`
      )
    }

    return selected
  }

  async #drain(): Promise<void> {
    if (this.#draining) return
    this.#draining = true

    try {
      while (this.#pending.length > 0) {
        const id = this.#pending.shift()
        if (!id) continue
        await this.#run(id)
      }
    } finally {
      this.#draining = false
    }
  }

  async #run(id: string): Promise<void> {
    const queued = this.#jobs.get(id)
    if (!queued || queued.status !== 'queued') return

    const startedAt = new Date().toISOString()
    this.#jobs.set(id, { ...queued, status: 'running', startedAt })
    const results: ScrapeJobResult[] = []

    try {
      for (const key of queued.collections) {
        const config = this.#jobCollections.get(id)?.find((item) => item.key === key)
        if (!config) throw new UnknownScraperCollectionError(`Missing scraper config: ${key}`)
        await this.#respectRequestInterval(config.request.minIntervalMs)

        const collection = await this.#scrape(config)
        results.push(await this.#writeArtifact(id, collection, config))
      }

      this.#jobs.set(id, {
        ...queued,
        status: 'completed',
        startedAt,
        finishedAt: new Date().toISOString(),
        results,
      })
      logger.info({ scrapeJobId: id, results }, 'Scrape job completed')
    } catch (error) {
      const message = errorMessage(error)
      this.#jobs.set(id, {
        ...queued,
        status: 'failed',
        startedAt,
        finishedAt: new Date().toISOString(),
        error: message,
      })
      logger.error({ error: message, scrapeJobId: id }, 'Scrape job failed')
    }
    this.#jobCollections.delete(id)
  }

  #scrape(config: ScraperCollectionConfig): Promise<ScrapedCollection> {
    return new LastStickerScraper().scrape(config)
  }

  async #respectRequestInterval(minimumIntervalMs: number): Promise<void> {
    const remainingDelay = minimumIntervalMs - (Date.now() - this.#lastRequestAt)
    if (remainingDelay > 0) await wait(remainingDelay)
    this.#lastRequestAt = Date.now()
  }

  async #writeArtifact(
    id: string,
    collection: ScrapedCollection,
    config: ScraperCollectionConfig
  ): Promise<ScrapeJobResult> {
    const relativeDirectory = join(scrapersConfig.outputDirectory, id)

    const directory = app.tmpPath(relativeDirectory)
    const filename = `${collection.key}.json`
    const artifactPath = join(directory, filename)
    const temporaryPath = `${artifactPath}.tmp`
    await mkdir(directory, { recursive: true })
    await writeFile(temporaryPath, `${JSON.stringify(collection, null, 2)}\n`, 'utf8')
    await rename(temporaryPath, artifactPath)

    if (scrapersConfig.insertIntoDb) {
      const slug = collection.title
        .toLowerCase()
        .replace(/[^a-zA-Z0-9 -]/g, '')
        .replace(/\s+/g, '-')
      let checklist = await Checklist.findBy('slug', slug)

      if (checklist && process.env.API_CARD_CATALOG_API_KEY && await Card.query().where('checklist_id', checklist.id).first()) {
        throw new Error('Cannot replace cards while the commerce catalog is enabled')
      }

      if (!checklist) {
        checklist = await Checklist.create({
          slug,
          name: collection.title,
          year: collection.year ?? 0,
          status: 'draft',
          totalCards: collection.checklistCardCount,
          type: config.type,
        })
      } else {
        checklist.merge({
          name: collection.title,
          year: collection.year ?? 0,
          totalCards: collection.checklistCardCount,
          type: config.type,
        })
        await checklist.save()
      }
      await Card.query().where('checklist_id', checklist.id).delete()
      await Card.createMany(
        collection.cards.map((card, index) => ({
          checklistId: checklist.id,
          name: card.title,
          number: card.number,
          section: card.section ?? null,
          type: card.type ?? null,
          order: index + 1,
          status: 'draft',
        }))
      )
    }
    return {
      collection: collection.key,
      cardCount: collection.checklistCardCount,
      artifact: join('tmp', relativeDirectory, filename),
    }
  }
}

export const scrapeJobRunner = new ScrapeJobRunner()
