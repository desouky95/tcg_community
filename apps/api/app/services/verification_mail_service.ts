import mail from '@adonisjs/mail/services/main'
import { renderResetPassword, renderVerifyEmail } from '@tcg/emails'
import type { ResetPasswordProps, VerifyEmailProps } from '@tcg/emails'
import env from '#start/env'

export async function sendVerificationEmail(email: string, options: VerifyEmailProps) {
  const storefrontUrl = env.get('API_PUBLIC_WEB_URL') || undefined
  await sendAccountEmail(email, await renderVerifyEmail({ ...options, storefrontUrl }))
}

export async function sendPasswordResetEmail(email: string, options: ResetPasswordProps) {
  const storefrontUrl = env.get('API_PUBLIC_WEB_URL') || undefined
  await sendAccountEmail(email, await renderResetPassword({ ...options, storefrontUrl }))
}

async function sendAccountEmail(
  email: string,
  { subject, html, text }: Awaited<ReturnType<typeof renderVerifyEmail>>
) {
  await mail.send((message) => {
    message.to(email).subject(subject).html(html).text(text)
  })
}
