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
