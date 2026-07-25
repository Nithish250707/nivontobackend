import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiText } from '@/lib/openai'
import { buildChatSystemPrompt } from '@/lib/prompts'
import { chatRequestSchema, chatResponseSchema } from '@/lib/schemas'

export async function POST(request) {
  try {
    const { message, agentName, agentType, userAnswers, agentData, history } = await parseJsonBody(
      request,
      chatRequestSchema,
    )

    const messages = [
      {
        role: 'system',
        content: buildChatSystemPrompt({ agentName, agentType, userAnswers, agentData }),
      },
      ...history,
      { role: 'user', content: message },
    ]

    const reply = await openaiText({ messages, temperature: 0.7 })
    const payload = chatResponseSchema.parse({ reply })

    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
