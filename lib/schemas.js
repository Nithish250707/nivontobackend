import { z } from 'zod'

const nonEmptyString = z.string().trim().min(1)

export const agentTypeSchema = z.enum(['finance', 'research', 'outreach'])

export const createAgentRequestSchema = z.object({
  description: z.string().trim().min(3),
})

export const createAgentResponseSchema = z.object({
  agent_name: nonEmptyString,
  agent_type: agentTypeSchema,
  agent_tagline: nonEmptyString,
  questions: z.array(nonEmptyString).length(3),
  first_message: nonEmptyString,
})

export const financeAnalysisRequestSchema = z.object({
  answers: z.array(nonEmptyString).length(3),
})

export const financeAnalysisResponseSchema = z.object({
  chart: z.object({
    labels: z.array(nonEmptyString).length(4),
    percentages: z.array(z.number().int().min(0).max(100)).length(4),
  }),
  insights: z
    .array(
      z.object({
        title: nonEmptyString,
        description: nonEmptyString,
      }),
    )
    .length(3),
})

export const researchBriefRequestSchema = z.object({
  topic: z.string().trim().min(2),
})

export const researchBriefResponseSchema = z.object({
  articles: z.array(
    z.object({
      headline: nonEmptyString,
      snippet: nonEmptyString,
      url: z.string().url(),
      time: nonEmptyString,
    }),
  ),
})

export const generateEmailRequestSchema = z.object({
  targetName: nonEmptyString,
  targetCompany: nonEmptyString,
  userGoal: nonEmptyString,
  userAnswers: z.array(nonEmptyString).min(1),
})

export const generateEmailResponseSchema = z.object({
  subject: nonEmptyString,
  body: nonEmptyString,
})

export const sendEmailRequestSchema = z.object({
  toEmail: z.string().email(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  fromName: z.string().trim().min(1).max(100).optional(),
})

export const chatHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1),
})

export const chatRequestSchema = z.object({
  message: nonEmptyString,
  agentName: nonEmptyString,
  agentType: agentTypeSchema,
  userAnswers: z.array(nonEmptyString).min(1),
  history: z.array(chatHistoryMessageSchema).max(30).default([]),
})

export const chatResponseSchema = z.object({
  reply: nonEmptyString,
})
