import { z } from 'zod'

const nonEmptyString = z.string().trim().min(1)

// ─── Shared ──────────────────────────────────────────────────────────────────

export const agentTypeSchema = z.enum([
  'finance',
  'research',
  'outreach',
  'job_application',
  'reddit_intel',
  'meeting_prep',
  'competitor_intel',
  'newsletter',
])

// ─── Create Agent ────────────────────────────────────────────────────────────

export const createAgentRequestSchema = z.object({
  description: z.string().trim().min(3),
})

export const createAgentResponseSchema = z.object({
  agent_name: nonEmptyString,
  agent_type: agentTypeSchema,
  agent_tagline: nonEmptyString,
  agent_emoji: nonEmptyString,
  questions: z.array(nonEmptyString).length(3),
  first_message: nonEmptyString,
})

// ─── Finance Analysis ────────────────────────────────────────────────────────

export const financeAnalysisRequestSchema = z.object({
  answers: z.array(nonEmptyString).length(3),
})

export const financeAnalysisResponseSchema = z.object({
  chart: z.object({
    labels: z.array(nonEmptyString).length(5),
    percentages: z.array(z.number().int().min(0).max(100)).length(5),
  }),
  insights: z
    .array(
      z.object({
        emoji: nonEmptyString,
        title: nonEmptyString,
        description: nonEmptyString,
        severity: z.enum(['high', 'medium', 'low']),
      }),
    )
    .length(3),
  quickWin: z.object({
    action: nonEmptyString,
    estimatedSaving: nonEmptyString,
    timeToComplete: nonEmptyString,
  }),
})

// ─── Research Brief ──────────────────────────────────────────────────────────

export const researchBriefRequestSchema = z.object({
  role: z.string().trim().min(1).default('professional'),
  topics: z.array(nonEmptyString).min(1),
  depth: z.enum(['quick', 'standard', 'deep']).default('standard'),
})

export const researchBriefResponseSchema = z.object({
  bigTheme: z.object({
    title: nonEmptyString,
    summary: nonEmptyString,
  }),
  articles: z.array(
    z.object({
      headline: nonEmptyString,
      url: z.string().url().optional(),
      summary: nonEmptyString,
      whyItMattersToYou: nonEmptyString,
      hotTake: nonEmptyString,
      timeAgo: nonEmptyString,
    }),
  ),
})

// ─── Generate Email ──────────────────────────────────────────────────────────

export const generateEmailRequestSchema = z.object({
  targetName: nonEmptyString,
  targetCompany: nonEmptyString,
  userGoal: nonEmptyString,
  userAnswers: z.array(nonEmptyString).min(1),
})

export const generateEmailResponseSchema = z.object({
  subjects: z.array(nonEmptyString).min(1),
  body: nonEmptyString,
  openingFact: nonEmptyString.optional(),
})

// ─── Send Email ──────────────────────────────────────────────────────────────

export const sendEmailRequestSchema = z.object({
  toEmail: z.string().email(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  fromName: z.string().trim().min(1).max(100).optional(),
})

// ─── Job Application ─────────────────────────────────────────────────────────

export const jobApplicationRequestSchema = z.object({
  jobDescription: z.string().trim().min(10),
  background: z.string().trim().min(5),
  resumeBullets: z.string().trim().optional(),
})

export const jobApplicationResponseSchema = z.object({
  matchScore: z.number().min(0).max(100),
  matchReason: nonEmptyString,
  resumeBullets: z
    .array(
      z.object({
        original: nonEmptyString,
        rewritten: nonEmptyString,
        whyBetter: nonEmptyString,
      }),
    )
    .length(5),
  coverLetter: nonEmptyString,
  companyInsight: nonEmptyString,
  interviewLandmines: z
    .array(
      z.object({
        question: nonEmptyString,
        howToAnswer: nonEmptyString,
      }),
    )
    .length(3),
})

// ─── Reddit Intel ────────────────────────────────────────────────────────────

export const redditIntelRequestSchema = z.object({
  topic: z.string().trim().min(1),
})

export const redditIntelResponseSchema = z.object({
  sentimentScore: z.number().min(0).max(100),
  verdict: nonEmptyString,
  loves: z
    .array(
      z.object({
        point: nonEmptyString,
        exampleQuote: nonEmptyString,
      }),
    )
    .length(3),
  hates: z
    .array(
      z.object({
        point: nonEmptyString,
        exampleQuote: nonEmptyString,
      }),
    )
    .length(3),
  questions: z.array(nonEmptyString).length(3),
  hiddenGem: nonEmptyString,
  totalPostsAnalysed: z.number().int().min(0),
})

// ─── Meeting Prep ────────────────────────────────────────────────────────────

export const meetingPrepRequestSchema = z.object({
  company: z.string().trim().min(1),
  person: z.string().trim().optional(),
  purpose: z.string().trim().min(1),
  userRole: z.string().trim().min(1),
})

export const meetingPrepResponseSchema = z.object({
  companySnapshot: nonEmptyString,
  hotTopics: z
    .array(
      z.object({
        topic: nonEmptyString,
        whyItMatters: nonEmptyString,
      }),
    )
    .length(3),
  smartQuestions: z
    .array(
      z.object({
        question: nonEmptyString,
        strategicValue: nonEmptyString,
      }),
    )
    .length(5),
  landmines: z
    .array(
      z.object({
        topic: nonEmptyString,
        why: nonEmptyString,
      }),
    )
    .length(2),
  yourStrongestAngle: nonEmptyString,
  impressThemWith: nonEmptyString,
  sourcesUsed: z.array(
    z.object({
      title: nonEmptyString,
      url: z.string().url().optional(),
    }),
  ),
})

// ─── Competitor Intel ────────────────────────────────────────────────────────

export const competitorIntelRequestSchema = z.object({
  productDescription: z.string().trim().min(5),
  targetMarket: z.string().trim().min(3),
  knownCompetitors: z.string().trim().optional(),
})

export const competitorIntelResponseSchema = z.object({
  competitors: z
    .array(
      z.object({
        name: nonEmptyString,
        pricing: nonEmptyString,
        bestFor: nonEmptyString,
        fatalWeakness: nonEmptyString,
        userSentiment: nonEmptyString,
        recentNews: nonEmptyString,
      }),
    )
    .min(3)
    .max(5),
  theGap: nonEmptyString,
  yourUnfairAdvantage: nonEmptyString,
  biggestThreat: z.object({
    name: nonEmptyString,
    why: nonEmptyString,
    howToDefend: nonEmptyString,
  }),
  thingsToSteal: z
    .array(
      z.object({
        from: nonEmptyString,
        what: nonEmptyString,
        why: nonEmptyString,
      }),
    )
    .length(3),
})

// ─── Newsletter ──────────────────────────────────────────────────────────────

export const newsletterRequestSchema = z.object({
  interests: z.array(nonEmptyString).min(1).max(5),
  profession: z.string().trim().min(1),
  email: z.string().email(),
})

export const newsletterResponseSchema = z.object({
  success: z.boolean(),
  subject: nonEmptyString,
  previewText: nonEmptyString,
  articlesCount: z.number().int().min(0),
})

// ─── Chat ────────────────────────────────────────────────────────────────────

export const chatHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1),
})

export const chatRequestSchema = z.object({
  message: nonEmptyString,
  agentName: nonEmptyString,
  agentType: agentTypeSchema,
  userAnswers: z.array(nonEmptyString).min(1),
  agentData: z.any().optional(),
  history: z.array(chatHistoryMessageSchema).max(30).default([]),
})

export const chatResponseSchema = z.object({
  reply: nonEmptyString,
})
