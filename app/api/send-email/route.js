import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { sendWithResend } from '@/lib/resend'
import { sendEmailRequestSchema } from '@/lib/schemas'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, sendEmailRequestSchema)
    await sendWithResend(input)

    return jsonResponse({ success: true, message: 'Email sent' })
  } catch (error) {
    return errorResponse(error)
  }
}
