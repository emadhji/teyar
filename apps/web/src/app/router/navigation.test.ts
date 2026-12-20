import { expect, it } from 'vitest'
import { navigation } from './navigation'
import { loginSchema } from '@/features/auth/application/signIn'
it('validates email and preserves spaces in passwords', () => {
  expect(loginSchema.safeParse({ email: 'invalid', password: '' }).success).toBe(false)
  expect(loginSchema.parse({ email: ' a@b.com ', password: ' abc ' }).password).toBe(' abc ')
})
it('exposes wallet and users only in the appropriate navigation', () => {
  for (const role of ['ADMIN', 'ACCOUNTANT', 'SUBSCRIBER'] as const) {
    const names = navigation(role).map((n) => n.slug)
    expect(names.includes('wallet')).toBe(role === 'SUBSCRIBER')
    expect(names.includes('users')).toBe(role === 'ADMIN')
  }
})
