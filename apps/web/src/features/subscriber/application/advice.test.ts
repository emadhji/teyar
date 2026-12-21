import { expect, it } from 'vitest'
import { advice } from './advice'
import type { Energy } from './energy'
const example: Energy = {
  current: { id: 'test', startsAt: '2026-03-01', endsAt: '2026-03-03', dueAt: '2026-03-10' },
  days: [
    { date: '2026-03-01', kwh: 3, reading: '3' },
    { date: '2026-03-02', kwh: 1, reading: '4' },
  ],
  change: 20,
  estimate: { state: 'COMPLETE', kwh: '4', total: 100 },
  last: undefined,
  month: undefined,
  monthTotal: 4,
}
it('suppresses tips for gaps, incomplete cycles and missing comparisons', () => {
  expect(advice(example)).toMatchObject({ average: 2, peak: { kwh: 3 } })
  expect(advice({ ...example, days: example.days.slice(1) })).toBeNull()
  expect(advice({ ...example, estimate: null })).toBeNull()
  expect(advice({ ...example, change: null })).toBeNull()
})
