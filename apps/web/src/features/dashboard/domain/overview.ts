import type { MeterSummary, Role } from '@teyar/shared-types'
export type InvoiceState = 'ISSUED' | 'PAID' | 'DRAFT' | 'REVIEW'
export interface Invoice {
  id: number
  meterNo: string
  total: number
  kwh: string
  cycleId: string
  status: InvoiceState
}
export type Notification = { id: number; message: string; createdAt: string }
export type Account = { id: number; name: string; email: string; role: Role; active: boolean }
export type Wallet = {
  balance: number
  entries: {
    id: number
    kind: 'TOPUP' | 'REFUND' | 'PAYMENT'
    amount: number
    balanceAfter: number
    createdAt: string
  }[]
}
export interface OverviewRepository {
  meters(): Promise<MeterSummary[]>
  invoices(): Promise<Invoice[]>
  wallet(): Promise<Wallet>
  notifications(): Promise<Notification[]>
  users(): Promise<Account[]>
}
export const invoiceNames: Record<InvoiceState, string> = {
  ISSUED: 'مستحقة',
  PAID: 'مدفوعة',
  DRAFT: 'مسودة',
  REVIEW: 'قيد المراجعة',
}
