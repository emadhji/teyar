import { isAxiosError } from 'axios'
import { api, http } from '@/shared/infrastructure/api'
import type {
  Meter,
  Bill,
  Wallet,
  Account,
  Notice,
  Ticket,
  Session,
  Receipt,
  Cycle,
  Entry,
  EnergySource,
} from '../domain/models'
const get = async <T>(url: string) => (await http.get<T>(url)).data
const post = async <T = unknown>(url: string, body: object = {}) =>
  (await http.post<T>(url, body)).data
export const source: EnergySource = {
  readings: api.readings,
  cycles: () => get<Cycle[]>('/cycles'),
  estimate: api.estimate,
}
export const portal = {
  meters: () => get<Meter[]>('/meters'),
  bills: () => get<Bill[]>('/invoices'),
  wallet: () => get<Wallet>('/wallet'),
  profile: () => get<Account>('/account'),
  sessions: () => get<Session[]>('/account/sessions'),
  notifications: () => get<Notice[]>('/notifications'),
  tickets: (kind: string) => get<Ticket[]>('/' + kind),
  budget: (meter: string, amount: number) =>
    post('/account/meters/' + encodeURIComponent(meter) + '/budget', { amount }),
  topup: (amount: number, requestId: string, password: string) =>
    post<Entry>('/wallet/topups', { amount, requestId, password }),
  pay: (id: number, password: string) => post<Receipt>('/invoices/' + id + '/pay', { password }),
  contact: (email: string, phone: string, password: string) =>
    post('/account/contact', { email, phone, password }),
  preferences: (notifyFinance: boolean, notifySupport: boolean) =>
    post('/account/preferences', { notifyFinance, notifySupport }),
  password: (password: string, next: string) => post('/account/password', { password, next }),
  revoke: (id: string) => post('/account/sessions/' + id + '/revoke'),
  read: (id: number) => post('/account/notifications/' + id + '/read'),
  submit: (kind: string, form: FormData) =>
    post<Ticket>('/' + kind, kind === 'faults' ? Object.fromEntries(form) : form),
  attachment: async (id: number, extension: string) => {
    const response = await http.get('/objections/' + id + '/attachment', { responseType: 'blob' })
    const url = URL.createObjectURL(response.data),
      a = document.createElement('a')
    a.href = url
    a.download = 'objection-' + id + '.' + extension
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },
}
export function explain(error: unknown) {
  if (!isAxiosError(error)) return error instanceof Error ? error.message : 'تعذّر إتمام الطلب.'
  const message = error.response?.data?.message
  if (message === 'Duplicate request') return 'سبق تنفيذ طلب الشحن. راجع سجل المحفظة.'
  if (message === 'Email already used') return 'هذا البريد مستخدم لحساب آخر.'
  if (message === 'Insufficient funds') return 'الرصيد غير كافٍ. اشحن المحفظة أولاً.'
  if (message === 'Incorrect password') return 'كلمة المرور غير صحيحة.'
  if (message === 'Demo payments disabled') return 'بوابة الشحن التجريبية معطلة.'
  if (error.response?.status === 413) return 'الحد الأقصى للمرفق ٢ ميغابايت.'
  if (error.response?.status === 400) return 'تحقق من الحقول وصيغة البيانات ثم أعد المحاولة.'
  if (error.response?.status === 404) return 'هذا السجل غير متاح للعملية المطلوبة.'
  return 'تعذّر تأكيد النتيجة. تحقّق من الاتصال وراجع السجل قبل إعادة المحاولة.'
}
