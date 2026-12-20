import { createHash } from 'node:crypto'
import type { Request, CookieOptions } from 'express'

export const cookieName = 'teyar_session'
export const cookieOptions: CookieOptions = {
  path: '/api',
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
}
export const digest = (token: string) => createHash('sha256').update(token).digest('hex')

// Require a custom header on same-origin requests. Never accept form submissions as an authenticated client.
export function browserHash(req: Request) {
  if (req.get('X-Teyar-Client') !== 'web') return
  const token = req.headers.cookie?.match(/(?:^|;\s*)teyar_session=([a-f0-9]{64})(?:;|$)/)?.[1]
  return token ? digest(token) : undefined
}
