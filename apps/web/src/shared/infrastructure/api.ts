import axios from 'axios'
import type { Health, Principal, MeterSummary } from '@teyar/shared-types'
export const http = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'X-Teyar-Client': 'web' },
})
const get = async <T>(path: string) => (await http.get<T>(path)).data
const post = async <T>(path: string, payload?: object) => (await http.post<T>(path, payload)).data

export const api = {
  health: () => get<Health>('/health'),
  current: () => get<{ user: Principal | null }>('/auth/browser'),
  login: (email: string, password: string) => post('/auth/browser', { email, password }),
  logout: () => post('/auth/logout'),
  me: () => get<Principal>('/auth/me'),
  meters: () => get<MeterSummary[]>('/meters'),
  readings: (meterNo: string) =>
    get<MeterSummary['readings']>('/meters/' + encodeURIComponent(meterNo) + '/readings'),
  estimate: (meterNo: string, cycle: string) =>
    get<{
      state: 'COMPLETE' | 'PARTIAL' | 'MISSING_DATA'
      kwh: string | null
      total: number | null
    }>('/meters/' + encodeURIComponent(meterNo) + '/estimate/' + encodeURIComponent(cycle)),
  list: (
    resource:
      | 'users'
      | 'subscribers'
      | 'areas'
      | 'notifications'
      | 'cycles'
      | 'tariffs'
      | 'invoices'
      | 'wallet'
      | 'payments'
      | 'objections'
      | 'faults'
      | 'reports'
      | 'audit-logs',
  ) => get<unknown>('/' + resource),
  approve: (id: number) => post('/invoices/' + id + '/approve'),
  topup: (amount: number, requestId: string) => post('/wallet/topups', { amount, requestId }),
  pay: (id: number) => post('/invoices/' + id + '/pay'),
  report: (meterNo: string, description: string) => post('/faults', { meterNo, description }),
  objectToBill: (invoiceId: number, reason: string) => post('/objections', { invoiceId, reason }),
}
