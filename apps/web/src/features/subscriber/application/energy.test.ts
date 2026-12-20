import { expect, it } from 'vitest'
import { dailyUsage, energy } from './energy'
import type { EnergySource } from '../domain/models'
const reading = (day: string, kwh: string) => ({
  measuredAt: '2026-' + day + 'T00:00:00.000Z',
  kwh,
})
const rows = [
  reading('03-01', '50'),
  reading('02-28', '41.2'),
  reading('02-01', '30'),
  reading('01-01', '20'),
]
it('attributes a midnight reading to the previous day without bridging missing days', () => {
  expect(dailyUsage(rows)).toEqual([{ date: '2026-02-28', kwh: 8.8, reading: '50' }])
  expect(dailyUsage([reading('02-01', '12'), reading('02-02', '11')])).toEqual([])
})
const source: EnergySource = {
  readings: async () => rows,
  cycles: async () => [
    { id: '02', startsAt: rows[2].measuredAt, endsAt: rows[0].measuredAt, dueAt: '2026-03-15' },
    { id: '01', startsAt: rows[3].measuredAt, endsAt: rows[2].measuredAt, dueAt: '2026-02-15' },
  ],
  estimate: async () => ({ state: 'COMPLETE', total: 2000, kwh: '20' }),
}
it('compares only completed cycles', async () => {
  expect(await energy(source, '1')).toMatchObject({
    month: '2026-02',
    monthTotal: 8.8,
    change: 100,
  })
  expect(
    (
      await energy(
        { ...source, estimate: async () => ({ state: 'PARTIAL', kwh: '12', total: 1200 }) },
        '1',
      )
    ).change,
  ).toBeNull()
})
it('can display an account with no readings or billing cycles', async () => {
  expect(
    await energy({ ...source, cycles: async () => [], readings: async () => [] }, '1'),
  ).toMatchObject({ days: [], change: null, estimate: null })
})
