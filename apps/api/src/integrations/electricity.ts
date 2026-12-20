import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { MeterState } from '@prisma/client'

// Only the explicit seed command calls this adapter. Each array is indexed
// by UTC days since the first cycle boundary, including the opening reading.
export function loadFixture() {
  const load = <T>(name: string): T =>
    JSON.parse(readFileSync(resolve(__dirname, '../../../../mock-data', name + '.json'), 'utf8'))
  return {
    subscribers: load<{ name: string; email: string; accountNo: string }[]>('subscribers'),
    meters:
      load<
        { number: string; accountNo: string; area: string; tariff: string; state: MeterState }[]
      >('meters'),
    tariffs:
      load<{ code: string; name: string; tiers: { fromKwh: number; price: number }[] }[]>(
        'tariffs',
      ),
    cycles:
      load<{ id: string; startsAt: string; endsAt: string; dueAt: string }[]>('billing-cycles'),
    readings: load<Record<string, number[]>>('readings'),
  }
}
