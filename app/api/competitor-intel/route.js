import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { COMPETITOR_INTEL_SYSTEM_PROMPT, buildCompetitorIntelUserPrompt } from '@/lib/prompts'
import { competitorIntelRequestSchema, competitorIntelResponseSchema } from '@/lib/schemas'
import { tavilySearchSafe } from '@/lib/tavily'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, competitorIntelRequestSchema)

    // Step 1: Find competitors in this space
    const discoveryResults = await tavilySearchSafe({
      query: `${input.productDescription} competitors alternatives ${input.targetMarket} 2025`,
      searchDepth: 'advanced',
      maxResults: 8,
    })

    // Step 2: Search known competitors if provided
    let knownCompetitorResults = []
    if (input.knownCompetitors && input.knownCompetitors.toLowerCase() !== 'not sure') {
      const competitors = input.knownCompetitors
        .split(/[,;]+/)
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 3)

      const competitorSearches = await Promise.all(
        competitors.map((comp) =>
          tavilySearchSafe({
            query: `${comp} pricing features reviews 2025`,
            searchDepth: 'basic',
            maxResults: 3,
          }),
        ),
      )

      knownCompetitorResults = competitorSearches.flat()
    }

    // Step 3: Search for Reddit/user sentiment
    const sentimentResults = await tavilySearchSafe({
      query: `${input.productDescription} vs alternatives reddit review`,
      searchDepth: 'basic',
      maxResults: 5,
    })

    // Combine all research data
    const allResearch = [...discoveryResults, ...knownCompetitorResults, ...sentimentResults]
    const researchData = allResearch.length > 0
      ? allResearch
          .map((r) => `- "${r.headline}": ${r.snippet}`)
          .join('\n')
      : 'No live research data available — use your knowledge of this market.'

    const result = await openaiJson({
      messages: [
        { role: 'system', content: COMPETITOR_INTEL_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildCompetitorIntelUserPrompt({
            productDescription: input.productDescription,
            targetMarket: input.targetMarket,
            knownCompetitors: input.knownCompetitors,
            researchData,
          }),
        },
      ],
      temperature: 0.4,
      retries: 1,
    })

    const payload = competitorIntelResponseSchema.parse(result)
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
