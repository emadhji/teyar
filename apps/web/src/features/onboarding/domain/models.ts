export type Area = { id: number; name: string }
export type Identity = {
  name: string
  phone: string | null
  email: string
  areaId?: number | null
  area: { name: string } | null
}
export type LinkRequest = {
  id: number
  meterNo: string
  state: 'PENDING' | 'APPROVED' | 'REJECTED'
  reason: string | null
  createdAt: string
  decidedAt: string | null
  subscriberId: number
  subscriber?: { accountNo: string; user: Identity }
}
export type Customer = {
  assignments: { id: number; meterNo: string; startedAt: string | null; endedAt: string | null }[]
  id: number
  accountNo: string
  user: Identity
  meters: { number: string; area: { name: string }; tariff: { name: string } }[]
  wallet?: { balance: number }
  entries: {
    id: number
    createdAt: string
    kind: 'TOPUP' | 'REFUND' | 'PAYMENT'
    source: string
    actor: string
    amount: number
    reference: string
    receipt?: string
    invoiceId?: number
    meter?: string
    cycle?: string
    area?: string
  }[]
}
export function normalizeNumber(s: string) {
  return s.replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
}
