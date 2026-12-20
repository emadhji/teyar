import { totals } from '@/features/accountant/application/summary'
import type { Data } from '../domain/models'
export function regions(d: Data, cycle: string) {
  return d.areas.map((area) => {
    const meters = new Set(d.meters.filter((m) => m.area.name === area.name).map((m) => m.number))
    const bills = d.bills.filter((b) => meters.has(b.meterNo) && (!cycle || b.cycleId === cycle))
    return { name: area.name, count: meters.size, ...totals(bills) }
  })
}
