import { z } from 'zod'
import { api } from '@/shared/infrastructure/api'
import type { OverviewRepository } from '../domain/overview'

const invoice = z.object({
  id: z.number(),
  meterNo: z.string(),
  total: z.number(),
  kwh: z.string(),
  cycleId: z.string(),
  status: z.enum(['ISSUED', 'PAID', 'DRAFT', 'REVIEW']),
})
const notification = z.object({ id: z.number(), message: z.string(), createdAt: z.string() })
const account = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['ADMIN', 'ACCOUNTANT', 'SUBSCRIBER']),
  active: z.boolean(),
})
const wallet = z.object({
  balance: z.number(),
  entries: z.array(
    z.object({
      id: z.number(),
      kind: z.enum(['TOPUP', 'REFUND', 'PAYMENT']),
      amount: z.number(),
      balanceAfter: z.number(),
      createdAt: z.string(),
    }),
  ),
})
export const repository: OverviewRepository = {
  meters: api.meters,
  invoices: async () => invoice.array().parse(await api.list('invoices')),
  notifications: async () => notification.array().parse(await api.list('notifications')),
  wallet: async () => wallet.parse(await api.list('wallet')),
  users: async () => account.array().parse(await api.list('users')),
}
