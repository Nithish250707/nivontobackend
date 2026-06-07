import { HttpError } from '@/lib/errors'
import { requireEnv } from '@/lib/env'
import { fetchWithTimeout } from '@/lib/net'

const TAVILY_ENDPOINT = 'https://api.tavily.com/search'

/**
 * Advanced Tavily search with configurable options.
 */
export async function tavilySearchAdvanced({
  query,
  searchDepth = 'advanced',
  maxResults = 5,
  includeRawContent = false,
  topic = 'general',
}) {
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
        query,
        search_depth: searchDepth,
        max_results: maxResults,
        include_answer: false,
        include_raw_content: includeRawContent,
        topic,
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

  return results.slice(0, maxResults).map((result) => ({
    headline: result?.title?.trim() || 'Untitled article',
    snippet: result?.content?.trim() || 'No description available.',
    url: result?.url,
    rawContent: result?.raw_content ?? null,
    time: formatTime(result?.published_date),
  }))
}

/**
 * Basic Tavily search — backward-compatible with original signature.
 */
export async function tavilySearch(topic) {
  return tavilySearchAdvanced({
    query: topic,
    searchDepth: 'basic',
    maxResults: 3,
  })
}

/**
 * Safe wrapper — returns empty array on failure instead of throwing.
 * Used by agents that gracefully degrade when Tavily is down.
 */
export async function tavilySearchSafe(options) {
  try {
    if (typeof options === 'string') {
      return await tavilySearch(options)
    }
    return await tavilySearchAdvanced(options)
  } catch (error) {
    console.error('Tavily search failed (falling back):', error?.message)
    return []
  }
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
