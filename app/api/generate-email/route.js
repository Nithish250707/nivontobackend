import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { buildGenerateEmailPrompt } from '@/lib/prompts'
import { generateEmailRequestSchema, generateEmailResponseSchema } from '@/lib/schemas'
import { hasPlaceholders, isThreeParagraphEmail, buildFallbackEmail } from '@/lib/email'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, generateEmailRequestSchema)

    let payload

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = await openaiJson({
        messages: [{ role: 'user', content: buildGenerateEmailPrompt(input) }],
        temperature: 0.6,
        retries: 1,
      })

      payload = generateEmailResponseSchema.parse(result)

      if (
        !hasPlaceholders(payload.subject) &&
        !hasPlaceholders(payload.body) &&
        isThreeParagraphEmail(payload.body)
      ) {
        break
      }
    }

    if (!payload) {
      payload = buildFallbackEmail(input)
    }

    if (hasPlaceholders(payload.subject) || hasPlaceholders(payload.body) || !isThreeParagraphEmail(payload.body)) {
      payload = buildFallbackEmail(input)
    }

    return jsonResponse(generateEmailResponseSchema.parse(payload))
  } catch (error) {
    return errorResponse(error)
  }
}
