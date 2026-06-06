import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { researchBriefRequestSchema, researchBriefResponseSchema } from '@/lib/schemas'
import { tavilySearch } from '@/lib/tavily'

export async function POST(request) {
  try {
    const { topic } = await parseJsonBody(request, researchBriefRequestSchema)
    const articles = await tavilySearch(topic)

    const payload = researchBriefResponseSchema.parse({ articles })
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
