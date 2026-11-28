import mail from '@adonisjs/mail/services/main'
import { renderVerifyEmail } from '@tcg/emails'
import type { VerifyEmailProps } from '@tcg/emails'
import env from '#start/env'

export async function sendVerificationEmail(email: string, options: VerifyEmailProps) {
  const storefrontUrl = env.get('API_PUBLIC_WEB_URL') || undefined
  const { subject, html, text } = await renderVerifyEmail({ ...options, storefrontUrl })
  await mail.send((message) => {
    message.to(email).subject(subject).html(html).text(text)
  })
}
