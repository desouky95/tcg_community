import Checklist from '#models/checklist'
import { recomputeCollectionCounts } from '#services/collection_progress_service'
import db from '@adonisjs/lucid/services/db'
import { Job } from '@adonisjs/queue'
import type { JobOptions } from '@adonisjs/queue/types'

interface CalcChecklistPayload {}

export default class CalcChecklist extends Job<CalcChecklistPayload> {
  static options: JobOptions = {
    queue: 'default',
    maxRetries: 3,
    removeOnComplete: false,
    removeOnFail: false,
  }

  // Same counting rule as saves, so the hourly run never disagrees with live totals.
  async execute() {
    const checklists = await Checklist.query().select('id').orderBy('id')
    for (const checklist of checklists) {
      await db.transaction((trx) => recomputeCollectionCounts(trx, checklist.id))
    }
  }

  async failed(error: Error) {
    console.error('CalcChecklist failed:', error.message)
  }
}
