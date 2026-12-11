import scrapersConfig from '#config/scrapers'
import Checklist from '#models/checklist'
import ScrapeArtifact from '#models/scrape_artifact'
import ScrapeJob from '#models/scrape_job'
import { ChecklistUpdateError } from '#services/checklist_card_updates'
import { applyScrapedCards, scrapeIsComplete } from '#services/scrapers/scrape_card_updates'
import { ChecklistService } from '#services/checklist_service'
import {
  collectionKey,
  scrapeJobId,
  type ScrapeArtifactData,
  type ScrapeJobResult,
  type ScrapeJobSnapshot,
  type ScraperCollectionConfig,
  type CollectionKey,
  type ScrapedCollection,
} from '#services/scrapers/contracts'
import LastStickerScraper, { lastStickerUrl } from '#services/scrapers/laststicker_scraper'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import db from '@adonisjs/lucid/services/db'
import { createHash, randomUUID } from 'node:crypto'
import stringHelpers from '@adonisjs/core/helpers/string'
import { readdirSync } from 'node:fs'
import { glob, mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export class UnknownScraperCollectionError extends Error {}

const previewLifetime = 24 * 60 * 60 * 1000
const jobHeartbeatInterval = 30_000
const jobHeartbeatLifetime = 120_000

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
    const directory = app.tmpPath(scrapersConfig.outputDirectory)
    // A terminal job is published after its artifacts, so read job state first.
    const snapshots = await ScrapeJob.all()
    const staleBefore = Date.now() - jobHeartbeatLifetime
    const [shared, localJobs] = await Promise.all([
      ScrapeArtifact.query().select('id', db.raw("artifact - 'cards' as artifact")),
      readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return []
        throw error
      }),
    ])
    const artifacts = new Map(shared.map(({ id, artifact }) => [id, artifact]))
    for (const job of localJobs) {
      if (!job.isDirectory()) continue
      for await (const collection of glob(join(directory, job.name, '*.json'), {
        withFileTypes: true,
      })) {
        const id = `${job.name}:${collection.name.slice(0, -5)}`
        if (artifacts.has(id)) continue
        const { cards, ...content } = JSON.parse(
          await readFile(join(directory, job.name, collection.name), 'utf-8')
        ) as ScrapeArtifactData
        artifacts.set(id, content)
      }
    }
    const approvals = artifacts.size
      ? await db.from('checklist_scrape_approvals').select('id', 'checklist_id')
      : []
    const approved = new Map(approvals.map((item) => [item.id, item.checklist_id]))
    const jobs = new Map<string, { name: string; content: ScrapeArtifactData }[]>()
    for (const [id, content] of artifacts) {
      const separator = id.indexOf(':')
      const job = id.slice(0, separator)
      const key = id.slice(separator + 1)
      const applied = approved.get(id)
      if (applied) {
        content.outcome =
          content.advertisedCardCount === content.checklistCardCount && content.skippedRows === 0
            ? 'updated'
            : 'partial'
        content.checklistId = applied
        delete content.reason
      }
      const collection = { name: `${key}.json`, content }
      const collections = jobs.get(job)
      if (collections) collections.push(collection)
      else jobs.set(job, [collection])
    }
    const history = snapshots.map((snapshot) => {
      const collections = jobs.get(snapshot.id) ?? []
      jobs.delete(snapshot.id)
      const pending = snapshot.status === 'queued' || snapshot.status === 'running'
      return {
        job: {
          name: snapshot.id,
          parentPath: directory,
          createdAt: snapshot.createdAt.toUTC().toISO(),
          status:
            pending && snapshot.updatedAt.toMillis() < staleBefore
              ? ('failed' as const)
              : snapshot.status,
        },
        collections,
      }
    })
    for (const [name, collections] of jobs) {
      const [firstScrapedAt] = collections.flatMap(({ content }) => content.scrapedAt ?? []).sort()
      history.push({
        job: {
          name,
          parentPath: directory,
          createdAt: firstScrapedAt ?? null,
          status: 'completed',
        },
        collections,
      })
    }
    return history.sort(
      (a, b) =>
        (b.job.createdAt ?? '').localeCompare(a.job.createdAt ?? '') ||
        a.job.name.localeCompare(b.job.name)
    )
  }

  listJobs() {
    const relativeDirectory = join(scrapersConfig.outputDirectory)
    const directory = app.tmpPath(relativeDirectory)

    const jobs = readdirSync(directory, { recursive: true, withFileTypes: true })

    return jobs
  }

  async enqueue(
    requestedCollections?: readonly string[],
    requestedUrls?: readonly string[]
  ): Promise<ScrapeJobSnapshot> {
    const collections = requestedUrls?.length
      ? requestedUrls.map((url) => {
          let canonical: string
          try {
            canonical = lastStickerUrl(url)
          } catch {
            throw new UnknownScraperCollectionError(`Unsupported scraper URL: ${url}`)
          }
          const key = collectionKey(
            createHash('sha256').update(canonical).digest('hex').slice(0, 16)
          )
          return {
            source: 'laststicker',
            key,
            enabled: true,
            url: canonical,
            request: scrapersConfig.collections[0]!.request,
          } satisfies ScraperCollectionConfig
        })
      : this.#resolveCollections(requestedCollections)
    const unique = [...new Map(collections.map((config) => [config.key, config])).values()]
    const id = scrapeJobId(randomUUID())
    const record = await ScrapeJob.create({ id, status: 'queued' })
    const job = {
      id,
      collections: unique.map(({ key }) => key),
      createdAt: record.createdAt.toJSDate().toISOString(),
      status: 'queued',
    } as const satisfies ScrapeJobSnapshot

    this.#jobs.set(id, job)
    this.#jobCollections.set(id, unique)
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
    let runningId: string | undefined
    const heartbeat = setInterval(() => {
      const ids = runningId ? [runningId, ...this.#pending] : this.#pending
      if (!ids.length) return
      void ScrapeJob.query()
        .whereIn('id', ids)
        .whereIn('status', ['queued', 'running'])
        .update({ updated_at: new Date() })
        .catch((error: unknown) =>
          logger.error({ err: error }, 'Could not refresh scrape job heartbeat')
        )
    }, jobHeartbeatInterval)
    heartbeat.unref()

    try {
      while (this.#pending.length > 0) {
        runningId = this.#pending.shift()!
        await this.#run(runningId)
      }
    } finally {
      clearInterval(heartbeat)
      this.#draining = false
    }
  }

  async #run(id: string): Promise<void> {
    const queued = this.#jobs.get(id)
    if (!queued || queued.status !== 'queued') return

    const startedAt = new Date().toISOString()
    const results: ScrapeJobResult[] = []

    try {
      await this.#setJobStatus({ ...queued, status: 'running', startedAt })
      for (const key of queued.collections) {
        const config = this.#jobCollections.get(id)?.find((item) => item.key === key)
        if (!config) throw new UnknownScraperCollectionError(`Missing scraper config: ${key}`)
        await this.#respectRequestInterval(config.request.minIntervalMs)

        let artifact: ScrapeArtifactData = { requestedUrl: config.url, outcome: 'rejected' }
        try {
          const collection = await this.#scrape(config)
          artifact = { ...artifact, ...collection, checklistType: config.type }
          artifact = await this.#applyLinked(artifact, collection)
        } catch (error) {
          artifact.reason = errorMessage(error)
        }
        results.push(await this.#writeArtifact(id, key, artifact))
      }

      await this.#setJobStatus({
        ...queued,
        status: 'completed',
        startedAt,
        finishedAt: new Date().toISOString(),
        results,
      })
      logger.info({ scrapeJobId: id, results }, 'Scrape job completed')
    } catch (error) {
      const message = errorMessage(error)
      await this.#setJobStatus({
        ...queued,
        status: 'failed',
        startedAt,
        finishedAt: new Date().toISOString(),
        error: message,
      }).catch((statusError: unknown) => {
        logger.error({ err: statusError, scrapeJobId: id }, 'Could not publish scrape job failure')
      })
      logger.error({ error: message, scrapeJobId: id }, 'Scrape job failed')
    }
    this.#jobCollections.delete(id)
  }

  async #setJobStatus(job: ScrapeJobSnapshot) {
    this.#jobs.set(job.id, job)
    await ScrapeJob.query().where('id', job.id).update({
      status: job.status,
      updated_at: new Date(),
    })
  }

  #scrape(config: ScraperCollectionConfig): Promise<ScrapedCollection> {
    return new LastStickerScraper().scrape(config)
  }

  async #respectRequestInterval(minimumIntervalMs: number): Promise<void> {
    const remainingDelay = minimumIntervalMs - (Date.now() - this.#lastRequestAt)
    if (remainingDelay > 0) await wait(remainingDelay)
    this.#lastRequestAt = Date.now()
  }

  async #applyLinked(
    artifact: ScrapeArtifactData,
    collection: ScrapedCollection
  ): Promise<ScrapeArtifactData> {
    if (!scrapersConfig.insertIntoDb) return { ...artifact, outcome: 'scraped' }
    const requestedUrl = lastStickerUrl(artifact.requestedUrl)
    const sourceUrl = lastStickerUrl(collection.sourceUrl)
    const result = await db.transaction(async (trx) => {
      const checklist = await Checklist.query({ client: trx })
        .where('scraperSourceUrl', requestedUrl)
        .forUpdate()
        .first()
      if (!checklist)
        return { outcome: 'review', reason: 'Link this source or create a checklist' } as const
      if (sourceUrl !== requestedUrl)
        return {
          outcome: 'relink',
          checklistId: checklist.id,
          checklistVersion: checklist.version,
          reason: 'The collection URL changed',
        } as const
      await applyScrapedCards(trx, checklist, collection)
      return { outcome: scrapeIsComplete(collection) ? 'updated' : 'partial', checklist } as const
    })
    if (result.checklist) {
      await new ChecklistService().refreshExport(result.checklist)
      return {
        ...artifact,
        outcome: result.outcome,
        checklistId: result.checklist.id,
        reason:
          result.outcome === 'partial' ? 'Incomplete scrape; omitted cards were kept' : undefined,
      }
    }
    return { ...artifact, ...result }
  }

  async approve(job: string, key: string, requestedId: number | null, expectedVersion?: number) {
    if (!/^[0-9a-f-]{36}$/.test(job) || !/^[a-z0-9][a-z0-9-]*$/.test(key)) {
      throw new ChecklistUpdateError(410, 'The scrape preview is unavailable')
    }
    const id = `${job}:${key}`
    const priorResult = (receipt: {
      requested_checklist_id: number | null
      checklist_id: number
    }) => {
      if (receipt.requested_checklist_id !== requestedId) {
        throw new ChecklistUpdateError(
          409,
          'This preview was already approved for a different choice'
        )
      }
      return { checklistId: receipt.checklist_id }
    }
    const previous = await db.from('checklist_scrape_approvals').where('id', id).first()
    if (previous) return priorResult(previous)

    const artifact = await this.#readArtifact(job, key)
    if (!artifact.scrapedAt || Date.now() - Date.parse(artifact.scrapedAt) >= previewLifetime) {
      throw new ChecklistUpdateError(410, 'The scrape preview expired')
    }
    if (artifact.outcome !== 'review' && artifact.outcome !== 'relink') {
      throw new ChecklistUpdateError(409, 'This scrape is not awaiting approval')
    }
    const url = lastStickerUrl(artifact.sourceUrl)
    const result = await db.transaction(async (trx) => {
      // Serialize URL claims and read the receipt again after acquiring the lock.
      await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', [url])
      const receipt = await trx.from('checklist_scrape_approvals').where('id', id).first()
      if (receipt) return { data: priorResult(receipt) }
      if (await Checklist.query({ client: trx }).where('scraperSourceUrl', url).first()) {
        throw new ChecklistUpdateError(409, 'This URL is already linked to a checklist')
      }
      let checklist: Checklist
      if (requestedId !== null) {
        const target = await Checklist.query({ client: trx })
          .where('id', requestedId)
          .forUpdate()
          .first()
        if (!target || target.version !== expectedVersion || target.status === 'archived') {
          throw new ChecklistUpdateError(
            409,
            'Checklist changed. Review the current revision before linking.'
          )
        }
        if (
          artifact.outcome === 'relink' &&
          (artifact.checklistId !== target.id ||
            target.scraperSourceUrl !== lastStickerUrl(artifact.requestedUrl))
        ) {
          throw new ChecklistUpdateError(409, 'The previous source link changed')
        }
        if (artifact.outcome === 'review' && target.scraperSourceUrl) {
          throw new ChecklistUpdateError(409, 'This checklist already has a source link')
        }
        checklist = target
      } else {
        if (artifact.outcome === 'relink')
          throw new ChecklistUpdateError(409, 'Choose the original checklist to relink')
        const baseSlug = stringHelpers.slug(artifact.title) || 'checklist'
        const existingSlug = await Checklist.query({ client: trx }).where('slug', baseSlug).first()
        checklist = await Checklist.create(
          {
            slug: existingSlug ? `${baseSlug}-${randomUUID().slice(0, 8)}` : baseSlug,
            name: artifact.title,
            year: artifact.year ?? 0,
            type: artifact.checklistType ?? 'card',
            status: 'draft',
            version: 1,
          },
          { client: trx }
        )
      }
      checklist.scraperSourceUrl = url
      await applyScrapedCards(trx, checklist, artifact)
      await trx.table('checklist_scrape_approvals').insert({
        id,
        checklist_id: checklist.id,
        requested_checklist_id: requestedId,
      })
      return { checklist, data: { checklistId: checklist.id } }
    })
    if (result.checklist) await new ChecklistService().refreshExport(result.checklist)
    return result.data
  }

  async #readArtifact(job: string, key: string): Promise<ScrapableArtifact> {
    const shared = await ScrapeArtifact.find(`${job}:${key}`)
    if (shared) return shared.artifact as ScrapableArtifact

    const path = app.tmpPath(join(scrapersConfig.outputDirectory, job, `${key}.json`))
    const json = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') throw new ChecklistUpdateError(410, 'The scrape preview expired')
      throw error
    })
    return JSON.parse(json) as ScrapableArtifact
  }

  async #writeArtifact(
    id: string,
    key: CollectionKey,
    artifact: ScrapeArtifactData
  ): Promise<ScrapeJobResult> {
    const relativeDirectory = join(scrapersConfig.outputDirectory, id)
    const directory = app.tmpPath(relativeDirectory)
    const filename = `${key}.json`
    const path = join(directory, filename)
    await mkdir(directory, { recursive: true })
    await writeFile(`${path}.tmp`, JSON.stringify(artifact), 'utf8')
    await ScrapeArtifact.create({ id: `${id}:${key}`, artifact })
    await rename(`${path}.tmp`, path)
    return {
      collection: key,
      cardCount: artifact.checklistCardCount ?? 0,
      artifact: join('tmp', relativeDirectory, filename),
      outcome: artifact.outcome,
      reason: artifact.reason,
    }
  }
}

type ScrapableArtifact = ScrapedCollection & ScrapeArtifactData

export const scrapeJobRunner = new ScrapeJobRunner()
