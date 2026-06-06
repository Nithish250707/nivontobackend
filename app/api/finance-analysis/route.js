import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { normalizePercentages } from '@/lib/maths'
import { openaiJson } from '@/lib/openai'
import { buildFinanceAnalysisPrompt } from '@/lib/prompts'
import { financeAnalysisRequestSchema, financeAnalysisResponseSchema } from '@/lib/schemas'

export async function POST(request) {
  try {
    const { answers } = await parseJsonBody(request, financeAnalysisRequestSchema)

    const result = await openaiJson({
      messages: [{ role: 'user', content: buildFinanceAnalysisPrompt(answers) }],
      temperature: 0.3,
      retries: 1,
    })

    const payload = financeAnalysisResponseSchema.parse(result)
    payload.chart.percentages = normalizePercentages(payload.chart.percentages)

    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
