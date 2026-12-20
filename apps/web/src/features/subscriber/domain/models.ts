import type { MeterSummary } from '@teyar/shared-types'
export type Meter = MeterSummary & {
  budget: number | null
  tariff: { name: string; tiers: { fromKwh: number; price: number }[] }
}
export type Cycle = { id: string; startsAt: string; endsAt: string; dueAt: string }
export type Reading = { measuredAt: string; kwh: string }
export type Estimate = {
  state: 'COMPLETE' | 'PARTIAL' | 'MISSING_DATA'
  total: number | null
  asOf?: string
  kwh: string | null
}
export type Receipt = { receipt: string; paidAt: string; invoiceId: number; id: number }
export type Bill = {
  id: number
  cycleId: string
  meterNo: string
  status: 'ISSUED' | 'PAID'
  issuedAt: string
  cycle: Cycle
  opening: Reading
  closing: Reading
  kwh: string
  total: number
  items: { id: number; price: number; kwh: string; amount: number }[]
  payment: Receipt | null
}
export type Entry = {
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
export type Stage = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'
export type Ticket = {
  id: number
  state: Stage
  createdAt: string
  reason?: string
  invoiceId?: number
  meterNo?: string
  description?: string
  category?: string
  decision: string | null
  attachment?: { extension: string } | null
  history: { at: string; state: Stage; decision: string | null }[]
}
export interface EnergySource {
  readings: (meter: string) => Promise<Reading[]>
  cycles: () => Promise<Cycle[]>
  estimate: (meter: string, id: string) => Promise<Estimate>
}
