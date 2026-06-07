import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { MEETING_PREP_SYSTEM_PROMPT, buildMeetingPrepUserPrompt } from '@/lib/prompts'
import { meetingPrepRequestSchema, meetingPrepResponseSchema } from '@/lib/schemas'
import { tavilySearchSafe } from '@/lib/tavily'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, meetingPrepRequestSchema)

    // Run 3 Tavily searches in parallel
    const [newsData, productData, problemsData] = await Promise.all([
      tavilySearchSafe({
        query: `${input.company} latest news 2025`,
        searchDepth: 'advanced',
        maxResults: 5,
      }),
      tavilySearchSafe({
        query: `${input.company} product features pricing`,
        searchDepth: 'advanced',
        maxResults: 5,
      }),
      tavilySearchSafe({
        query: `${input.company} problems challenges criticism`,
        searchDepth: 'advanced',
        maxResults: 5,
      }),
    ])

    const result = await openaiJson({
      messages: [
        { role: 'system', content: MEETING_PREP_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildMeetingPrepUserPrompt({
            company: input.company,
            person: input.person,
            purpose: input.purpose,
            userRole: input.userRole,
            newsData,
            productData,
            problemsData,
          }),
        },
      ],
      temperature: 0.4,
      retries: 1,
    })

    const payload = meetingPrepResponseSchema.parse(result)

    // Attach source URLs from Tavily results
    if (!payload.sourcesUsed || payload.sourcesUsed.length === 0) {
      payload.sourcesUsed = [...newsData, ...productData, ...problemsData]
        .filter((a) => a.url)
        .slice(0, 6)
        .map((a) => ({ title: a.headline, url: a.url }))
    }

    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
