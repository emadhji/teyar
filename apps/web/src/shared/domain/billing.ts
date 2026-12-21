import type { MeterSummary } from '@teyar/shared-types'
export type Meter = MeterSummary & {
  assignments?: { id: number; startedAt: string | null }[]
  faults?: Repair[]
  budget: number | null
  tariff: { id?: number; name: string; tiers: { fromKwh: number; price: number }[] }
}
export type Cycle = { id: string; startsAt: string; endsAt: string; dueAt: string }
export type Reading = { measuredAt: string; kwh: string }
export type Estimate = {
  state: 'COMPLETE' | 'PARTIAL' | 'MISSING_DATA'
  total: number | null
  asOf?: string
  kwh: string | null
}
export type Receipt = {
  refund?: { createdAt: string; entryId: number; objectionId: number } | null
  receipt: string
  paidAt: string
  invoiceId: number
  id: number
}
export type Bill = {
  assignmentId?: number
  assignment?: { subscriberId: number; subscriber: { accountNo: string; user: { name: string } } }
  meter?: { area: { name: string } }
  remindedAt?: string | null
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
export type Stage = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED'
export type Ticket = {
  restoredAt?: string | null
  repairStartedAt?: string | null
  cause?: string | null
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
export type Repair = {
  id: number
  cause: string
  outageAt: string | null
  repairStartedAt: string | null
  repairResult: string | null
  restoredAt: string | null
}
