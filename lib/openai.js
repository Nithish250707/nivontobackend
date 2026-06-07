import { HttpError } from '@/lib/errors'
import { requireEnv } from '@/lib/env'
import { fetchWithTimeout } from '@/lib/net'

const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions'

function extractMessageContent(payload) {
  const content = payload?.choices?.[0]?.message?.content

  if (typeof content === 'string') {
    return content
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item?.text === 'string' ? item.text : ''))
      .join('')
  }

  throw new HttpError(502, 'OpenAI response did not include message content')
}

function parseJsonContent(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim()

    return JSON.parse(cleaned)
  }
}

async function requestChatCompletion({ messages, temperature = 0.7, responseFormat }) {
  const apiKey = requireEnv('OPENAI_API_KEY')
  const model = process.env.OPENAI_MODEL ?? 'gpt-4o'

  const response = await fetchWithTimeout(
    OPENAI_ENDPOINT,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        ...(responseFormat ? { response_format: responseFormat } : {}),
      }),
    },
    45000,
  )

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const upstream = data?.error?.message ?? `OpenAI request failed with status ${response.status}`
    throw new HttpError(502, upstream)
  }

  return data
}

export async function openaiJson({ messages, temperature = 0.4, retries = 0 }) {
  let lastError

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const data = await requestChatCompletion({
      messages,
      temperature,
      responseFormat: { type: 'json_object' },
    })

    const raw = extractMessageContent(data)

    try {
      return parseJsonContent(raw)
    } catch (error) {
      lastError = error
    }
  }

  throw new HttpError(502, `Failed to parse JSON from OpenAI: ${lastError?.message ?? 'unknown error'}`)
}

export async function openaiText({ messages, temperature = 0.7 }) {
  const data = await requestChatCompletion({ messages, temperature })
  return extractMessageContent(data).trim()
}

export async function openaiJsonWithSchema({ messages, schema, temperature = 0.4 }) {
  const data = await requestChatCompletion({
    messages,
    temperature,
    responseFormat: {
      type: 'json_schema',
      json_schema: {
        name: schema.name,
        schema: schema.definition,
        strict: true,
      },
    },
  })

  const raw = extractMessageContent(data)
  return parseJsonContent(raw)
}
