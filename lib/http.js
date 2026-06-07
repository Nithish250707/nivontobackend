import { ZodError } from 'zod'

import { HttpError } from '@/lib/errors'

export async function parseJsonBody(request, schema) {
  let body

  try {
    body = await request.json()
  } catch {
    throw new HttpError(400, 'Invalid JSON body')
  }

  return schema.parse(body)
}

export function jsonResponse(data, init = {}) {
  return Response.json(data, init)
}

export function errorResponse(error) {
  if (error instanceof ZodError) {
    return jsonResponse(
      {
        error: 'Invalid request body',
        details: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 },
    )
  }

  if (error instanceof HttpError) {
    return jsonResponse({ error: error.message }, { status: error.status })
  }

  console.error(error)
  return jsonResponse({ error: 'Internal server error' }, { status: 500 })
}
