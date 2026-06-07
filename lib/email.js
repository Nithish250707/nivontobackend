const placeholderPattern = /(\[.+?\]|<.+?>|\{\{.+?\}\}|\(insert.+?\))/i

export function hasPlaceholders(text) {
  if (typeof text !== 'string') {
    return false
  }

  return placeholderPattern.test(text)
}

export function paragraphCount(text) {
  if (typeof text !== 'string') {
    return 0
  }

  return text
    .split(/\n\s*\n/g)
    .map((part) => part.trim())
    .filter(Boolean).length
}

export function isThreeParagraphEmail(text) {
  if (paragraphCount(text) === 3) {
    return true
  }

  const lines = text
    .split(/\n/g)
    .map((line) => line.trim())
    .filter(Boolean)

  return lines.length === 3
}

export function buildFallbackEmail({ targetName, targetCompany, userGoal, userAnswers }) {
  const capabilities = userAnswers.join(', ')

  const subject = `Quick ${userGoal} idea for ${targetCompany}`
  const body = [
    `Hi ${targetName}, I have been following ${targetCompany} and noticed how consistently you ship practical product improvements that customers actually use.`,
    `I build AI tools (${capabilities}) and I see a clear fit to help your team improve speed and outcomes in this area with minimal operational overhead.`,
    `If useful, I can send a one-page outline with 2 specific ways we could partner for your ${userGoal} goal and you can tell me if either is worth a short call.`,
  ].join('\n\n')

  return { subject, body }
}

/**
 * Generate a clean HTML email template for the newsletter agent.
 */
export function buildNewsletterHtml({ subject, bigTheme, articles, date, profession, signOff }) {
  const articleCards = articles
    .map(
      (a, i) => `
      <tr>
        <td style="padding: 20px 0; border-bottom: 1px solid #2a2a2a;">
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px;">
            ${i + 1} of ${articles.length}
          </p>
          <h3 style="margin: 0 0 8px 0; font-size: 17px; color: #f0f0f0; line-height: 1.35;">
            <a href="${a.url || '#'}" style="color: #f0f0f0; text-decoration: none;">${a.headline}</a>
          </h3>
          <p style="margin: 0 0 10px 0; font-size: 14px; color: #ccc; line-height: 1.5;">
            ${a.summary}
          </p>
          <p style="margin: 0 0 8px 0; font-size: 13px; color: #10b981; line-height: 1.5;">
            <strong>Why this matters to you:</strong> ${a.whyItMattersToYou}
          </p>
          <p style="margin: 0; font-size: 13px; color: #f59e0b; line-height: 1.5;">
            <strong>Hot take:</strong> ${a.boldTake}
          </p>
        </td>
      </tr>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #111; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #111;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">
          <!-- Header -->
          <tr>
            <td style="padding-bottom: 30px; border-bottom: 2px solid #10b981;">
              <h1 style="margin: 0 0 4px 0; font-size: 22px; color: #f0f0f0; font-weight: 700;">
                ${subject}
              </h1>
              <p style="margin: 0; font-size: 13px; color: #888;">
                ${date} · Curated for ${profession}s
              </p>
            </td>
          </tr>

          <!-- Big Theme -->
          <tr>
            <td style="padding: 28px 0; border-bottom: 1px solid #2a2a2a;">
              <p style="margin: 0 0 8px 0; font-size: 11px; color: #10b981; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600;">
                Today's Big Theme
              </p>
              <h2 style="margin: 0 0 10px 0; font-size: 19px; color: #f0f0f0; line-height: 1.35;">
                ${bigTheme.title}
              </h2>
              <p style="margin: 0; font-size: 14px; color: #ccc; line-height: 1.6;">
                ${bigTheme.summary}
              </p>
            </td>
          </tr>

          <!-- Articles -->
          ${articleCards}

          <!-- Sign-off -->
          <tr>
            <td style="padding: 30px 0 10px 0;">
              <p style="margin: 0; font-size: 14px; color: #888; line-height: 1.6;">
                ${signOff}
              </p>
              <p style="margin: 16px 0 0 0; font-size: 12px; color: #555;">
                Powered by Nivonto · Your personal AI research agent
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
