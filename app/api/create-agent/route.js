import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { CREATE_AGENT_SYSTEM_PROMPT } from '@/lib/prompts'
import { createAgentRequestSchema, createAgentResponseSchema } from '@/lib/schemas'

export async function POST(request) {
  try {
    const { description } = await parseJsonBody(request, createAgentRequestSchema)

    const result = await openaiJson({
      messages: [
        { role: 'system', content: CREATE_AGENT_SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
      temperature: 0.5,
      retries: 1,
    })

    const payload = createAgentResponseSchema.parse(result)
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
