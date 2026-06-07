import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { RESEARCH_SYSTEM_PROMPT, buildResearchUserPrompt } from '@/lib/prompts'
import { researchBriefRequestSchema, researchBriefResponseSchema } from '@/lib/schemas'
import { tavilySearchSafe } from '@/lib/tavily'

export async function POST(request) {
  try {
    const { role, topics, depth } = await parseJsonBody(request, researchBriefRequestSchema)

    const maxResults = depth === 'deep' ? 8 : depth === 'quick' ? 3 : 5

    // Run targeted searches in parallel
    const searchQueries = topics.slice(0, 2)
    const searchResults = await Promise.all(
      searchQueries.map((query) =>
        tavilySearchSafe({
          query: `${query} latest 2025`,
          searchDepth: 'advanced',
          maxResults,
        }),
      ),
    )

    // Merge and deduplicate by URL
    const seen = new Set()
    const allArticles = searchResults.flat().filter((a) => {
      if (!a.url || seen.has(a.url)) return false
      seen.add(a.url)
      return true
    })

    if (allArticles.length === 0) {
      // Fallback: use GPT-4o's knowledge with a note
      const fallbackResult = await openaiJson({
        messages: [
          { role: 'system', content: RESEARCH_SYSTEM_PROMPT },
          {
            role: 'user',
            content: buildResearchUserPrompt({
              role,
              topics,
              depth,
              articles: [
                {
                  headline: 'Live data unavailable — using AI knowledge',
                  snippet: `Generating a brief on ${topics.join(', ')} from current knowledge. Live article links are not available.`,
                  url: 'https://example.com',
                },
              ],
            }),
          },
        ],
        temperature: 0.5,
        retries: 1,
      })

      const payload = researchBriefResponseSchema.parse(fallbackResult)
      return jsonResponse(payload)
    }

    // Feed articles to GPT-4o for synthesis
    const result = await openaiJson({
      messages: [
        { role: 'system', content: RESEARCH_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildResearchUserPrompt({
            role,
            topics,
            depth,
            articles: allArticles.slice(0, 8),
          }),
        },
      ],
      temperature: 0.5,
      retries: 1,
    })

    const payload = researchBriefResponseSchema.parse(result)
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
