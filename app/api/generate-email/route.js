import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { OUTREACH_SYSTEM_PROMPT, buildOutreachUserPrompt } from '@/lib/prompts'
import { generateEmailRequestSchema, generateEmailResponseSchema } from '@/lib/schemas'
import { hasPlaceholders, buildFallbackEmail } from '@/lib/email'
import { tavilySearchSafe } from '@/lib/tavily'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, generateEmailRequestSchema)

    // Search for a real recent fact about the company
    let companyFact = null
    const companyResults = await tavilySearchSafe({
      query: `${input.targetCompany} latest news 2025`,
      searchDepth: 'basic',
      maxResults: 3,
    })

    if (companyResults.length > 0) {
      companyFact = companyResults[0].snippet
    }

    const userBackground = input.userAnswers.join(' | ')

    let payload

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = await openaiJson({
        messages: [
          { role: 'system', content: OUTREACH_SYSTEM_PROMPT },
          {
            role: 'user',
            content: buildOutreachUserPrompt({
              targetName: input.targetName,
              targetCompany: input.targetCompany,
              userGoal: input.userGoal,
              userBackground,
              companyFact,
            }),
          },
        ],
        temperature: 0.6,
        retries: 1,
      })

      payload = generateEmailResponseSchema.parse(result)

      // Validate no placeholders in any subject or body
      const hasAnyPlaceholders =
        payload.subjects.some((s) => hasPlaceholders(s)) || hasPlaceholders(payload.body)

      if (!hasAnyPlaceholders) {
        break
      }
    }

    if (!payload || payload.subjects.some((s) => hasPlaceholders(s)) || hasPlaceholders(payload.body)) {
      // Build a safe fallback
      const fallback = buildFallbackEmail(input)
      payload = {
        subjects: [fallback.subject],
        body: fallback.body,
        openingFact: 'Fallback email — live company data was not available.',
      }
    }

    return jsonResponse(generateEmailResponseSchema.parse(payload))
  } catch (error) {
    return errorResponse(error)
  }
}
