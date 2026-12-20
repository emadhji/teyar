import { z } from 'zod'
import type { AccountRepository, Credentials } from '../domain/account'
export const loginSchema = z.object({
  email: z.string().trim().email('أدخل بريداً إلكترونياً صالحاً'),
  password: z.string().min(1, 'أدخل كلمة المرور').max(72, 'كلمة المرور طويلة جداً'),
})
export function signIn(repository: AccountRepository, values: Credentials) {
  return repository.authenticate(loginSchema.parse(values))
}
