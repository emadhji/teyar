import { PrismaClient, Role } from '@prisma/client'
import { hash } from 'bcryptjs'
import { loadFixture } from '../src/integrations/electricity'
import { calculate, needsReview } from '../src/modules/billing/charges'

const db = new PrismaClient()
async function seed() {
  const password = process.env.SEED_PASSWORD
  if (process.env.NODE_ENV === 'production' || !password || password.length < 12)
    throw new Error('Local demo only. Set SEED_PASSWORD (12+ characters)')
  const data = loadFixture()
  const passwordHash = await hash(password, 12)
  await db.$transaction(
    async (tx) => {
      if (await tx.user.count()) {
        if (await tx.auditLog.findFirst({ where: { action: 'DEMO_SEED' } })) return
        throw new Error('Seed requires a fresh demo database')
      }
      const admin = await tx.user.create({
        data: { email: 'admin@teyar.test', name: 'مدير النظام', role: Role.ADMIN, passwordHash },
      })
      const areas = new Map<string, number>()
      for (const name of new Set(data.meters.map((m) => m.area))) {
        const area = await tx.area.create({ data: { name } })
        areas.set(name, area.id)
        await tx.user.create({
          data: {
            email:
              areas.size === 1
                ? 'accountant@teyar.test'
                : 'accountant' + areas.size + '@teyar.test',
            name: 'محاسب ' + name,
            role: 'ACCOUNTANT',
            areaId: area.id,
            passwordHash,
          },
        })
      }
      for (const { tiers, ...tariff } of data.tariffs)
        await tx.tariff.create({ data: { ...tariff, tiers: { create: tiers } } })
      const cycles = data.cycles.map((c) => ({
        id: c.id,
        startsAt: new Date(c.startsAt),
        endsAt: new Date(c.endsAt),
        dueAt: new Date(c.dueAt),
      }))
      await tx.billingCycle.createMany({ data: cycles })
      for (const { accountNo, ...user } of data.subscribers) {
        await tx.user.create({
          data: {
            ...user,
            passwordHash,
            role: 'SUBSCRIBER',
            subscriber: { create: { accountNo, wallet: { create: { balance: 0 } } } },
          },
        })
      }
      for (const fixture of data.meters) {
        const meterNo = fixture.number
        const meter = await tx.meter.create({
          data: {
            number: meterNo,
            state: fixture.state,
            areaId: areas.get(fixture.area)!,
            subscriberId: (
              await tx.subscriber.findUniqueOrThrow({ where: { accountNo: fixture.accountNo } })
            ).id,
            tariffId: (await tx.tariff.findUniqueOrThrow({ where: { code: fixture.tariff } })).id,
          },
          include: { tariff: { include: { tiers: { orderBy: { fromKwh: 'asc' } } } } },
        })
        await tx.user.update({ where: { id: meter.subscriberId }, data: { areaId: meter.areaId } })
        await tx.meterAssignment.create({ data: { meterNo, subscriberId: meter.subscriberId! } })
        const series = data.readings[meterNo]
        if (series.some((v, i) => i > 0 && v < series[i - 1]))
          throw new Error('Decreasing meter reading')
        const rows = await tx.reading.createManyAndReturn({
          data: series.map((kwh, i) => ({
            meterNo,
            kwh,
            measuredAt: new Date(+cycles[0].startsAt + 86400000 * i),
          })),
        })
        const byTime = new Map(rows.map((r) => [+r.measuredAt, r]))
        const history: number[] = []
        for (const cycle of cycles) {
          const opening = byTime.get(+cycle.startsAt),
            closing = byTime.get(+cycle.endsAt)
          if (!opening || !closing) continue
          const kwh = closing.kwh.minus(opening.kwh)
          const { items, total } = calculate(kwh, meter.tariff.tiers)
          const review = needsReview(kwh.toNumber(), history)
          history.push(kwh.toNumber())
          const issued = cycle !== cycles.at(-1) && !review
          await tx.invoice.create({
            data: {
              meterNo,
              cycleId: cycle.id,
              openingId: opening.id,
              closingId: closing.id,
              kwh,
              total,
              status: review ? 'REVIEW' : issued ? 'ISSUED' : 'DRAFT',
              items: { create: items },
              approvedById: issued ? admin.id : null,
              issuedAt: issued ? cycle.endsAt : null,
            },
          })
        }
      }
      await tx.auditLog.create({
        data: { action: 'DEMO_SEED', actorId: admin.id, target: '2025-07/2026-06' },
      })
    },
    { timeout: 60000 },
  )
  console.log({
    meters: await db.meter.count(),
    readings: await db.reading.count(),
    invoices: await db.invoice.count(),
  })
}
seed().finally(() => db.$disconnect())
