import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { PostHog, type EventMessage } from 'posthog-node'

/** Error messages can echo user input, so mask emails and phone-like numbers. */
function redact(message: string) {
  return message
    .replace(/[^\s"'<>(),;:=]+@[^\s"'<>(),;:=]+/g, '[email]')
    .replace(/\+?\d{8,}/g, '[number]')
}

function redactEvent(event: EventMessage | null) {
  for (const exception of event?.properties?.$exception_list ?? []) {
    if (typeof exception.value === 'string') exception.value = redact(exception.value)
  }
  return event
}

const key = env.get('API_POSTHOG_KEY')
const client =
  key && !app.inTest
    ? new PostHog(key, { host: env.get('API_POSTHOG_HOST'), beforeSend: redactEvent })
    : undefined

/** Does nothing until API_POSTHOG_KEY is set. Never pass personal data in `properties`. */
export function trackError(error: unknown, properties: Record<string, unknown>) {
  client?.captureException(error, {
    properties: { app: 'api', environment: app.nodeEnvironment, ...properties },
  })
}

export async function flushErrors() {
  await client?.shutdown()
}
