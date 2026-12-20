import { expect, it, vi } from 'vitest'
import { loadOverview } from './loadOverview'
import type { OverviewRepository } from '../domain/overview'
it('sums only issued balances, groups energy by cycle and requests wallets only for subscribers', async () => {
  const base = { meterNo: '123', total: 100, kwh: '2', cycleId: '2026-02' }
  const repo: OverviewRepository = {
    meters: async () => [],
    invoices: async () => [
      { ...base, id: 1, status: 'ISSUED' },
      { ...base, id: 2, meterNo: '124', status: 'PAID' },
      { ...base, id: 3, cycleId: '2026-04', status: 'DRAFT' },
    ],
    wallet: vi.fn(async () => ({ balance: 15, entries: [] })),
    users: async () => [],
    notifications: async () => [],
  }
  const admin = await loadOverview(repo, 'ADMIN')
  expect(admin.outstanding).toBe(100)
  expect(admin.pending).toBe(1)
  expect(admin.series.map((s) => s.kwh)).toEqual([4, 2])
  expect(repo.wallet).not.toHaveBeenCalled()
  expect((await loadOverview(repo, 'SUBSCRIBER')).wallet?.balance).toBe(15)
})
