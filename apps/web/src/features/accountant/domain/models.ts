import type { Bill, Cycle, Meter, Ticket } from '@/shared/domain/billing'
export type Invoice = Omit<Bill, 'status' | 'issuedAt'> & {
  status: Bill['status'] | 'DRAFT' | 'REVIEW'
  issuedAt: string | null
  reviewNote: string | null
  reviewedAt: string | null
}
export type Objection = Ticket & { invoiceId: number; reason: string }
export type Region = {
  regionName?: string
  meters: (Meter & { subscriberId: number | null })[]
  subscribers: {
    id: number
    accountNo: string
    user: { name: string; area?: { name: string } | null }
  }[]
  bills: Invoice[]
  tickets: Objection[]
  cycles: Cycle[]
}
export type Decision = 'REJECT' | 'RESOLVE' | 'REFUND'
