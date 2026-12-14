import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'
import type { ScraperCollectionConfig } from '#services/scrapers/contracts'

export default class RunScrapeJob extends Job<{ id: string; collections: ScraperCollectionConfig[] }> {
  static options: JobOptions = { queue: 'scraper', maxRetries: 3 }

  async execute() {
    // fallow-ignore-next-line circular-dependency -- the runner dispatches this job; the dynamic import breaks the cycle at runtime.
    const { scrapeJobRunner } = await import('#services/scrapers/scrape_job_runner')
    await scrapeJobRunner.run(this.payload.id, this.payload.collections)
  }
}
