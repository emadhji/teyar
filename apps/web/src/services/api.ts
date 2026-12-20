import axios from 'axios'
import { create } from 'zustand'
import { QueryClient } from '@tanstack/react-query'
import type { Health, Principal, Tokens, MeterSummary } from '@teyar/shared-types'

export const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })
export const useSession = create<{ tokens: Tokens | null }>(() => ({ tokens: null }))
const http = axios.create({ baseURL: '/api', timeout: 10000 })
http.interceptors.request.use((config) => {
  const token = useSession.getState().tokens?.accessToken
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})
const get = async <T>(path: string) => (await http.get<T>(path)).data
const post = async <T>(path: string, payload?: object) => (await http.post<T>(path, payload)).data
function session(tokens: Tokens | null) {
  queries.clear()
  useSession.setState({ tokens })
}

export const api = {
  health: () => get<Health>('/health'),
  async login(email: string, password: string) {
    session(await post<Tokens>('/auth/login', { email, password }))
  },
  async refresh() {
    const tokens = useSession.getState().tokens
    if (!tokens) throw new Error('No session')
    const renewed = await post<Tokens>('/auth/refresh', { refreshToken: tokens.refreshToken })
    if (tokens === useSession.getState().tokens) session(renewed)
  },
  async logout() {
    try {
      await post('/auth/logout')
    } finally {
      session(null)
    }
  },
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
