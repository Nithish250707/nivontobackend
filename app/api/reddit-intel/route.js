import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { REDDIT_INTEL_SYSTEM_PROMPT, buildRedditIntelUserPrompt } from '@/lib/prompts'
import { redditIntelRequestSchema, redditIntelResponseSchema } from '@/lib/schemas'
import { fetchRedditPosts, fetchRedditReviews } from '@/lib/reddit'

export async function POST(request) {
  try {
    const { topic } = await parseJsonBody(request, redditIntelRequestSchema)

    // Fetch Reddit data in parallel — no API key needed
    const [posts, reviews] = await Promise.all([
      fetchRedditPosts(topic),
      fetchRedditReviews(topic),
    ])

    const totalPosts = posts.length + reviews.length

    if (totalPosts === 0) {
      // Fallback: use GPT-4o's knowledge
      const result = await openaiJson({
        messages: [
          { role: 'system', content: REDDIT_INTEL_SYSTEM_PROMPT },
          {
            role: 'user',
            content: buildRedditIntelUserPrompt({
              topic,
              posts: [],
              reviews: [],
              totalPosts: 0,
            }),
          },
        ],
        temperature: 0.5,
        retries: 1,
      })

      const payload = redditIntelResponseSchema.parse(result)
      return jsonResponse(payload)
    }

    // Feed all Reddit data to GPT-4o for analysis
    const result = await openaiJson({
      messages: [
        { role: 'system', content: REDDIT_INTEL_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildRedditIntelUserPrompt({
            topic,
            posts: posts.slice(0, 15),
            reviews: reviews.slice(0, 10),
            totalPosts,
          }),
        },
      ],
      temperature: 0.4,
      retries: 1,
    })

    const payload = redditIntelResponseSchema.parse(result)
    return jsonResponse(payload)
  } catch (error) {
    return errorResponse(error)
  }
}
