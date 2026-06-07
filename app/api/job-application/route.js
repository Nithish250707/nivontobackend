import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { JOB_APPLICATION_SYSTEM_PROMPT, buildJobApplicationUserPrompt } from '@/lib/prompts'
import { jobApplicationRequestSchema, jobApplicationResponseSchema } from '@/lib/schemas'
import { tavilySearchSafe } from '@/lib/tavily'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, jobApplicationRequestSchema)

    // Extract company name from job description (first line or heuristic)
    const companyMatch = input.jobDescription.match(
      /(?:at|@|company:\s*|employer:\s*)([A-Z][A-Za-z0-9\s&.'-]+)/i,
    )
    const companyName = companyMatch ? companyMatch[1].trim() : null

    // Research the company if we found a name
    let companyResearch = null
    if (companyName) {
      const results = await tavilySearchSafe({
        query: `${companyName} culture values mission 2025`,
        searchDepth: 'advanced',
        maxResults: 5,
      })

      if (results.length > 0) {
        companyResearch = results
          .map((r) => `- ${r.headline}: ${r.snippet}`)
          .join('\n')
      }
    }

    const result = await openaiJson({
      messages: [
        { role: 'system', content: JOB_APPLICATION_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildJobApplicationUserPrompt({
            jobDescription: input.jobDescription,
            background: input.background,
            resumeBullets: input.resumeBullets || null,
            companyResearch,
          }),
        },
      ],
      temperature: 0.4,
      retries: 1,
    })

    const payload = jobApplicationResponseSchema.parse(result)
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
