import { Prisma } from '@prisma/client'
import { calculate, needsReview } from '../billing/charges'
export async function drafts(tx: Prisma.TransactionClient, cycleId: string) {
  const cycle = await tx.billingCycle.findUniqueOrThrow({ where: { id: cycleId } })
  const { reviewPercent } = await tx.settings.findUniqueOrThrow({ where: { id: 1 } })
  const meters = await tx.meter.findMany({
    where: { subscriberId: { not: null }, invoices: { none: { cycleId } } },
    include: {
      tariff: { include: { tiers: { orderBy: { fromKwh: 'asc' } } } },
      readings: {
        where: {
          assignment: { endedAt: null },
          measuredAt: { in: [cycle.startsAt, cycle.endsAt] },
        },
        orderBy: { measuredAt: 'asc' },
      },
      invoices: {
        where: { assignment: { endedAt: null }, cycle: { endsAt: { lte: cycle.startsAt } } },
        orderBy: { cycle: { endsAt: 'desc' } },
        take: 3,
      },
    },
  })
  let created = 0,
    skipped = 0
  for (const m of meters) {
    const [first, last] = m.readings
    if (!last || last.kwh.lt(first.kwh)) {
      skipped++
      continue
    }
    const kwh = last.kwh.minus(first.kwh)
    const review = needsReview(
      Number(kwh),
      m.invoices.map((i) => Number(i.kwh)),
      reviewPercent,
    )
    const { total, items } = calculate(kwh, m.tariff.tiers)
    await tx.invoice.create({
      data: {
        cycleId,
        meterNo: m.number,
        openingId: first.id,
        closingId: last.id,
        kwh,
        total,
        status: review ? 'REVIEW' : 'DRAFT',
        items: { create: items },
      },
    })
    created++
  }
  return { created, skipped }
}
