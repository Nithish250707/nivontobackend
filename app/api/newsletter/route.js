import { parseJsonBody, jsonResponse, errorResponse } from '@/lib/http'
import { openaiJson } from '@/lib/openai'
import { NEWSLETTER_SYSTEM_PROMPT, buildNewsletterUserPrompt } from '@/lib/prompts'
import { newsletterRequestSchema } from '@/lib/schemas'
import { tavilySearchSafe } from '@/lib/tavily'
import { sendHtmlWithResend } from '@/lib/resend'
import { buildNewsletterHtml } from '@/lib/email'

export async function POST(request) {
  try {
    const input = await parseJsonBody(request, newsletterRequestSchema)

    // Run searches for each interest topic in parallel
    const searchPromises = input.interests.slice(0, 3).map((interest) =>
      tavilySearchSafe({
        query: `${interest} latest news today 2025`,
        searchDepth: 'advanced',
        maxResults: 5,
      }),
    )

    const searchResults = await Promise.all(searchPromises)

    // Merge and deduplicate
    const seen = new Set()
    const allArticles = searchResults.flat().filter((a) => {
      if (!a.url || seen.has(a.url)) return false
      seen.add(a.url)
      return true
    })

    // Generate the newsletter content via GPT-4o
    const result = await openaiJson({
      messages: [
        { role: 'system', content: NEWSLETTER_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildNewsletterUserPrompt({
            interests: input.interests,
            profession: input.profession,
            articles: allArticles.length > 0
              ? allArticles.slice(0, 10)
              : [{
                  headline: 'Live data unavailable',
                  snippet: `Generating a brief on ${input.interests.join(', ')} from current knowledge.`,
                  url: 'https://example.com',
                  time: 'recent',
                }],
          }),
        },
      ],
      temperature: 0.5,
      retries: 1,
    })

    // Format the date
    const today = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    // Build the HTML email
    const html = buildNewsletterHtml({
      subject: result.subject || `Your ${input.interests[0]} Brief — ${today}`,
      bigTheme: result.bigTheme || { title: 'Today\'s Highlights', summary: '' },
      articles: (result.articles || []).slice(0, 5),
      date: today,
      profession: input.profession,
      signOff: result.signOff || 'Until next time — stay sharp.',
    })

    // Send via Resend
    const emailResult = await sendHtmlWithResend({
      toEmail: input.email,
      subject: result.subject || `Your ${input.interests[0]} Brief`,
      html,
      fromName: 'Your Nivonto Brief',
    })

    const messageId = emailResult?.data?.id ?? null
    const previewText = result.bigTheme?.summary?.slice(0, 120) || result.subject || ''

    return jsonResponse({
      success: true,
      subject: result.subject,
      previewText,
      articlesCount: (result.articles || []).length,
    })
  } catch (error) {
    return errorResponse(error)
  }
}
