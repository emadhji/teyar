import type { Receipt, Reading, Cycle, Estimate } from '@/shared/domain/billing'
export * from '@/shared/domain/billing'
export type Entry = {
  method?: string | null
  refund?: { objectionId: number; payment: { invoiceId: number } } | null
  id: number
  kind: 'TOPUP' | 'REFUND' | 'PAYMENT'
  amount: number
  balanceAfter: number
  createdAt: string
  payment: Receipt | null
}
export type Wallet = { balance: number; entries: Entry[] }
export type Account = {
  email: string
  name: string
  phone: string | null
  notifySupport: boolean
  notifyFinance: boolean
  subscriber: { accountNo: string }
}
export type Session = { id: string; current: boolean; createdAt: string | null; expiresAt: string }
export type Notice = { id: number; message: string; createdAt: string; readAt: string | null }
export interface EnergySource {
  readings: (meter: string) => Promise<Reading[]>
  cycles: () => Promise<Cycle[]>
  estimate: (meter: string, id: string) => Promise<Estimate>
}
