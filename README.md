# Nivonto Backend API

This project contains the backend routes for Nivonto's personalised AI agent workflow.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy env variables:

```bash
cp .env.example .env.local
```

3. Add keys to `.env.local`:

- `OPENAI_API_KEY`
- `OPENAI_MODEL` (defaults to `gpt-4o`)
- `TAVILY_API_KEY`
- `RESEND_API_KEY`

4. Start dev server:

```bash
npm run dev
```

5. Run backend smoke tests (with server running):

```bash
npm run smoke
```

Optional:

- Set `BASE_URL` if not using `http://localhost:3000`
- Set `TEST_EMAIL` to validate `/api/send-email` with your inbox

## API Routes

- `POST /api/create-agent`
  - Body: `{ "description": "..." }`
  - Returns: `{ agent_name, agent_type, agent_tagline, questions, first_message }`

- `POST /api/finance-analysis`
  - Body: `{ "answers": ["answer1", "answer2", "answer3"] }`
  - Returns: `{ chart, insights }`

- `POST /api/research-brief`
  - Body: `{ "topic": "..." }`
  - Returns: `{ articles }`

- `POST /api/generate-email`
  - Body: `{ "targetName", "targetCompany", "userGoal", "userAnswers" }`
  - Returns: `{ subject, body }`

- `POST /api/send-email`
  - Body: `{ "toEmail", "subject", "body", "fromName" }`
  - Returns: `{ success: true, message: "Email sent" }`

- `POST /api/chat`
  - Body: `{ "message", "agentName", "agentType", "userAnswers", "history" }`
  - Returns: `{ reply }`

## Notes

- All routes validate request payloads with Zod.
- AI routes parse JSON-only responses and return structured output.
- Standardized error responses are returned for invalid input and upstream failures.
- Upstream calls include timeout protection to avoid hanging requests.
# nivontobackend
