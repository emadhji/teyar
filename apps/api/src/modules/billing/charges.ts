import { Prisma } from '@prisma/client'

// Prices are whole SYP per kWh. Round each tier to the nearest SYP.
export function calculate(kwh: Prisma.Decimal, tiers: { fromKwh: number; price: number }[]) {
  if (kwh.isNegative() || tiers[0]?.fromKwh !== 0) throw new Error('Invalid consumption or tariff')
  const items = tiers
    .filter((t) => kwh.gt(t.fromKwh))
    .map((tier, index) => {
      const end = Prisma.Decimal.min(kwh, tiers[index + 1]?.fromKwh ?? kwh)
      const units = end.minus(tier.fromKwh)
      if (units.lte(0)) throw new Error('Tariff tiers must be ascending')
      return {
        kwh: units,
        price: tier.price,
        amount: units.times(tier.price).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP).toNumber(),
      }
    })
  return { items, total: items.reduce((sum, t) => sum + t.amount, 0) }
}

export function needsReview(current: number, history: number[], percent = 50) {
  if (history.length < 3) return false
  const average = history.slice(-3).reduce((a, b) => a + b, 0) / 3
  return Math.abs(current - average) > (average * percent) / 100
}
