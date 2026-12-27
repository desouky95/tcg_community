import { HttpResponse } from '@adonisjs/core/http'
import type { ApplicationService } from '@adonisjs/core/types'
import { tracingChannels } from '@adonisjs/queue'
import type { JobExecuteMessage } from '@adonisjs/queue/types'
import { randomUUID } from 'node:crypto'

export default class AppProvider {
  constructor(protected app: ApplicationService) {}

  /**
   * Register bindings to the container
   */
  register() {}

  /**
   * The container bindings have booted
   */
  async boot() {
    HttpResponse.macro('api', function (this: HttpResponse, data, meta) {
      const requestId = this.request.headers['x-request-id'] || randomUUID()
      return this.json({
        data,
        meta: { requestId, serverTimestamp: new Date().toISOString(), ...meta },
      })
    })

    HttpResponse.macro('paginated', function (this: HttpResponse, items, pagination, filters) {
      const requestId = this.request.headers['x-request-id'] || randomUUID()
      return this.json({
        data: items,
        meta: { requestId, serverTimestamp: new Date().toISOString(), ...pagination, filters },
      })
    })
  }

  /**
   * The application has been booted
   */
  async start() {
    const { trackError } = await import('#services/error_tracker')
    // The queue handles job errors itself; 'failed' means every retry is used up.
    tracingChannels.executeChannel.asyncEnd.subscribe((message) => {
      const { status, error, job, queue } = message as JobExecuteMessage
      if (status === 'failed') trackError(error, { job: job.name, queue })
    })
  }

  /**
   * The process has been started
   */
  async ready() {}

  /**
   * Preparing to shutdown the app
   */
  async shutdown() {
    const { flushErrors } = await import('#services/error_tracker')
    await flushErrors()
  }
}
