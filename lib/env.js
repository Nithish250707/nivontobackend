import { HttpError } from '@/lib/errors'

export function requireEnv(key) {
  const value = process.env[key]

  if (!value) {
    throw new HttpError(500, `Missing required environment variable: ${key}`)
  }

  return value
}
