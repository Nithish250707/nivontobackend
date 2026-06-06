import { HttpError } from '@/lib/errors'
import { requireEnv } from '@/lib/env'
import { fetchWithTimeout } from '@/lib/net'

const TAVILY_ENDPOINT = 'https://api.tavily.com/search'

export async function tavilySearch(topic) {
  const apiKey = requireEnv('TAVILY_API_KEY')

  const response = await fetchWithTimeout(
    TAVILY_ENDPOINT,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: topic,
        search_depth: 'basic',
        max_results: 3,
        include_answer: false,
      }),
    },
    30000,
  )

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const upstream = data?.error ?? `Tavily request failed with status ${response.status}`
    throw new HttpError(502, upstream)
  }

  const results = Array.isArray(data?.results) ? data.results : []

  return results.slice(0, 3).map((result) => ({
    headline: result?.title?.trim() || 'Untitled article',
    snippet: result?.content?.trim() || 'No description available.',
    url: result?.url,
    time: formatTime(result?.published_date),
  }))
}

function formatTime(value) {
  if (!value) {
    return 'recent'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'recent'
  }

  const diffMs = Date.now() - date.getTime()

  if (diffMs <= 0) {
    return 'just now'
  }

  const minutes = Math.floor(diffMs / (1000 * 60))

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  }

  const hours = Math.floor(minutes / 60)

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`
  }

  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}
