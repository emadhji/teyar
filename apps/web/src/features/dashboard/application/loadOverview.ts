import type { Role } from '@teyar/shared-types'
import type { OverviewRepository } from '../domain/overview'
export async function loadOverview(repo: OverviewRepository, role: Role) {
  const [meters, invoices, wallet] = await Promise.all([
    repo.meters(),
    repo.invoices(),
    role === 'SUBSCRIBER' ? repo.wallet() : null,
  ])
  const outstanding = invoices.filter((b) => b.status === 'ISSUED').reduce((n, b) => n + b.total, 0)
  const pending = invoices.filter((b) => b.status === 'DRAFT' || b.status === 'REVIEW').length
  const cycles = new Map<string, number>()
  for (const b of invoices) cycles.set(b.cycleId, (cycles.get(b.cycleId) ?? 0) + Number(b.kwh))
  const series = Array.from(cycles, ([cycle, kwh]) => ({ cycle, kwh }))
    .sort((a, b) => a.cycle.localeCompare(b.cycle))
    .slice(-6)
  return { meters, invoices, wallet, outstanding, pending, series }
}
export type Overview = Awaited<ReturnType<typeof loadOverview>>
