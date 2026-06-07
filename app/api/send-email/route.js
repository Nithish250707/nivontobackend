import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { sendWithResend } from '@/lib/resend'
import { sendEmailRequestSchema } from '@/lib/schemas'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, sendEmailRequestSchema)
    const result = await sendWithResend(input)

    const messageId = result?.data?.id ?? null
    const previewText = input.body.slice(0, 120).replace(/\n/g, ' ')

    return jsonResponse({
      success: true,
      messageId,
      previewText,
    })
  } catch (error) {
    return errorResponse(error)
  }
}
