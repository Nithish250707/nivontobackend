import { Resend } from 'resend'

import { HttpError } from '@/lib/errors'
import { requireEnv } from '@/lib/env'

export async function sendWithResend({ toEmail, subject, body }) {
  const apiKey = requireEnv('RESEND_API_KEY')
  const resend = new Resend(apiKey)

  const result = await resend.emails.send({
    from: 'Nivonto Agent <onboarding@resend.dev>',
    to: toEmail,
    subject,
    text: body,
  })

  if (result?.error) {
    throw new HttpError(502, result.error.message || 'Resend failed to send email')
  }

  return result
}
