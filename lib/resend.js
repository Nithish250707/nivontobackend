import { Resend } from 'resend'

import { HttpError } from '@/lib/errors'
import { requireEnv } from '@/lib/env'

/**
 * Send a plain-text email via Resend.
 */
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

/**
 * Send an HTML email via Resend — used by the newsletter agent.
 */
export async function sendHtmlWithResend({ toEmail, subject, html, fromName = 'Nivonto' }) {
  const apiKey = requireEnv('RESEND_API_KEY')
  const resend = new Resend(apiKey)

  const result = await resend.emails.send({
    from: `${fromName} <onboarding@resend.dev>`,
    to: toEmail,
    subject,
    html,
  })

  if (result?.error) {
    throw new HttpError(502, result.error.message || 'Resend failed to send HTML email')
  }

  return result
}
