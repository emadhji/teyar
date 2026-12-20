import type { EnergySource, Reading } from '../domain/models'
const day = 86400000
// A reading at midnight closes the preceding UTC day. Never fill gaps with zero.
export function dailyUsage(readings: Reading[]) {
  const ordered = [...readings].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt))
  return ordered.slice(1).flatMap((end, i) => {
    const start = ordered[i],
      value = Number(end.kwh) - Number(start.kwh)
    if (Date.parse(end.measuredAt) - Date.parse(start.measuredAt) !== day || value < 0) return []
    return [
      { date: start.measuredAt.slice(0, 10), kwh: Number(value.toFixed(3)), reading: end.kwh },
    ]
  })
}
export async function energy(source: EnergySource, meter: string) {
  const [rows, cycles] = await Promise.all([source.readings(meter), source.cycles()])
  const days = dailyUsage(rows)
  const [current, previous] = cycles
  const estimate = current ? await source.estimate(meter, current.id) : null
  const opening = rows.find((r) => r.measuredAt === previous?.startsAt)
  const closing = rows.find((r) => r.measuredAt === previous?.endsAt)
  const prior = opening && closing ? Number(closing.kwh) - Number(opening.kwh) : null
  const change =
    prior && prior > 0 && estimate?.state === 'COMPLETE'
      ? Math.round((100 * (Number(estimate.kwh) - prior)) / prior)
      : null
  const last = days.at(-1)
  const month = last?.date.slice(0, 7)
  const monthTotal = days
    .filter((d) => d.date.startsWith(month ?? ''))
    .reduce((n, d) => n + d.kwh, 0)
  return { days, estimate, current, change, last, month, monthTotal }
}
export type Energy = Awaited<ReturnType<typeof energy>>
