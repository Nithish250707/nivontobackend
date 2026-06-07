const baseUrl = process.env.BASE_URL || 'http://localhost:3000'
const testEmail = process.env.TEST_EMAIL || 'onboarding@resend.dev'

async function post(path, body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const json = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, json }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function sum(values) {
  return values.reduce((acc, value) => acc + value, 0)
}

async function run() {
  console.log(`Running smoke tests against ${baseUrl}`)

  const createAgent = await post('/api/create-agent', {
    description: 'I want a finance advisor',
  })
  assert(createAgent.ok, `create-agent failed: ${createAgent.status}`)
  assert(createAgent.json?.agent_type === 'finance', 'create-agent agent_type is not finance')
  assert(Array.isArray(createAgent.json?.questions) && createAgent.json.questions.length === 3, 'create-agent questions invalid')
  console.log('PASS /api/create-agent')

  const financeAnalysis = await post('/api/finance-analysis', {
    answers: ['$3000/month', 'food and Netflix', 'save $500/month'],
  })
  assert(financeAnalysis.ok, `finance-analysis failed: ${financeAnalysis.status}`)
  assert(financeAnalysis.json?.chart?.labels?.length === 4, 'finance-analysis labels invalid')
  assert(financeAnalysis.json?.chart?.percentages?.length === 4, 'finance-analysis percentages invalid')
  assert(sum(financeAnalysis.json.chart.percentages) === 100, 'finance-analysis percentages do not sum to 100')
  assert(financeAnalysis.json?.insights?.length === 3, 'finance-analysis insights invalid')
  console.log('PASS /api/finance-analysis')

  const researchBrief = await post('/api/research-brief', {
    topic: 'AI agent startups 2025',
  })
  assert(researchBrief.ok, `research-brief failed: ${researchBrief.status}`)
  assert(Array.isArray(researchBrief.json?.articles) && researchBrief.json.articles.length === 3, 'research-brief articles invalid')
  for (const article of researchBrief.json.articles) {
    assert(typeof article.url === 'string' && article.url.startsWith('http'), 'research-brief invalid URL')
  }
  console.log('PASS /api/research-brief')

  const generateEmail = await post('/api/generate-email', {
    targetName: 'John',
    targetCompany: 'Stripe',
    userGoal: 'partnership',
    userAnswers: ['building AI tools'],
  })
  assert(generateEmail.ok, `generate-email failed: ${generateEmail.status}`)
  assert(typeof generateEmail.json?.subject === 'string' && generateEmail.json.subject.length > 0, 'generate-email subject missing')
  assert(typeof generateEmail.json?.body === 'string' && generateEmail.json.body.length > 0, 'generate-email body missing')
  console.log('PASS /api/generate-email')

  const chat = await post('/api/chat', {
    message: 'where am I wasting money',
    agentName: 'Finance Advisor',
    agentType: 'finance',
    userAnswers: ['$3000', 'food', 'save more'],
    history: [],
  })
  assert(chat.ok, `chat failed: ${chat.status}`)
  assert(typeof chat.json?.reply === 'string' && chat.json.reply.toLowerCase().includes('food'), 'chat reply is too generic')
  console.log('PASS /api/chat')

  const sendEmail = await post('/api/send-email', {
    toEmail: testEmail,
    subject: 'test',
    body: 'test email',
    fromName: 'Nivonto',
  })
  assert(sendEmail.ok, `send-email failed: ${sendEmail.status}`)
  assert(sendEmail.json?.success === true, 'send-email did not return success')
  console.log(`PASS /api/send-email (to ${testEmail})`)

  console.log('All smoke tests passed')
}

run().catch((error) => {
  console.error('Smoke tests failed')
  console.error(error.message)
  process.exit(1)
})
