import { fetchWithTimeout } from '@/lib/net'

const REDDIT_SEARCH = 'https://www.reddit.com/search.json'
const USER_AGENT = 'Nivonto/1.0 (AI Agent Platform)'

/**
 * Fetch top Reddit posts for a topic (last month, sorted by top).
 */
export async function fetchRedditPosts(topic) {
  return fetchRedditSearch({
    query: topic,
    sort: 'top',
    time: 'month',
    limit: 25,
  })
}

/**
 * Fetch recent Reddit reviews for a topic.
 */
export async function fetchRedditReviews(topic) {
  return fetchRedditSearch({
    query: `${topic} review`,
    sort: 'new',
    time: 'month',
    limit: 25,
  })
}

/**
 * Internal search helper.
 */
async function fetchRedditSearch({ query, sort = 'top', time = 'month', limit = 25 }) {
  const params = new URLSearchParams({
    q: query,
    sort,
    t: time,
    limit: String(limit),
    restrict_sr: '',
    type: 'link',
  })

  try {
    const response = await fetchWithTimeout(
      `${REDDIT_SEARCH}?${params}`,
      {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      },
      15000,
    )

    if (!response.ok) {
      console.error(`Reddit search failed with status ${response.status}`)
      return []
    }

    const data = await response.json().catch(() => null)
    const children = data?.data?.children ?? []

    return children
      .filter((child) => child?.data?.title)
      .map((child) => {
        const post = child.data
        return {
          title: post.title,
          subreddit: post.subreddit_name_prefixed || `r/${post.subreddit}`,
          selftext: (post.selftext || '').slice(0, 500),
          score: post.score || 0,
          numComments: post.num_comments || 0,
          url: `https://www.reddit.com${post.permalink}`,
          created: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : null,
        }
      })
  } catch (error) {
    console.error('Reddit fetch failed:', error?.message)
    return []
  }
}
