import { api } from '@/shared/infrastructure/api'
import { isAxiosError } from 'axios'
import type { AccountRepository } from '../domain/account'
export const accounts: AccountRepository = {
  async current() {
    return (await api.current()).user
  },
  async authenticate({ email, password }) {
    try {
      await api.login(email, password)
      return await api.me()
    } catch (e) {
      throw new Error(
        isAxiosError(e) && e.response?.status === 401
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
          : 'تعذّر الاتصال بالخادم. تحقّق من تشغيل الخدمة وأعد المحاولة.',
      )
    }
  },
  async signOut() {
    await api.logout()
  },
}
