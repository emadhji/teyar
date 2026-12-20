import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { Database } from '../database/database.module'
const day = 86400000
// Use a stable daily increment so catching up after downtime matches daily runs.
export async function importDemo(db: Database, now: Date) {
  if (
    process.env.NODE_ENV === 'production' ||
    !['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL!).hostname)
  )
    throw new Error('Local demo only')
  return db.$transaction(
    async (tx) => {
      const seeded = await tx.auditLog.findFirst({ where: { action: 'DEMO_SEED' } })
      if (!seeded) throw new Error('Demo seed required')
      const last = await tx.billingCycle.findFirst({ orderBy: { endsAt: 'desc' } })
      if (!last) return 0
      const until = Math.min(+last.endsAt, Math.floor(+now / day) * day)
      const meters = await tx.meter.findMany({
        where: { state: 'ONLINE' },
        include: { readings: { orderBy: { measuredAt: 'desc' }, take: 1 } },
      })
      const rows = []
      for (const m of meters) {
        const start = m.readings[0]
        if (!start) continue
        let kwh = start.kwh
        for (
          let time = +start.measuredAt + day;
          time <= until && time <= +start.measuredAt + 366 * day;
          time += day
        ) {
          kwh = kwh.plus(2 + ((Math.floor(time / day) * 17 + Number(m.number.slice(-4))) % 7))
          rows.push({ meterNo: m.number, measuredAt: new Date(time), kwh })
        }
      }
      if (!rows.length) return 0
      const { count } = await tx.reading.createMany({ data: rows, skipDuplicates: true })
      if (count)
        await tx.auditLog.create({
          data: {
            actorId: seeded.actorId,
            action: 'AUTO_DEMO_READINGS',
            target: 'readings:' + count,
          },
        })
      return count
    },
    { isolationLevel: 'Serializable', timeout: 30000 },
  )
}
@Injectable()
export class DemoReadings implements OnModuleInit, OnModuleDestroy {
  constructor(private db: Database) {}
  private timer?: NodeJS.Timeout
  onModuleInit() {
    if (process.env.DEMO_READINGS !== 'true' || process.env.NODE_ENV === 'production') return
    const tick = () =>
      importDemo(this.db, new Date()).catch(() =>
        Logger.error('Demo readings import failed', 'DemoReadings'),
      )
    void tick()
    this.timer = setInterval(tick, 3600000)
    this.timer.unref()
  }
  onModuleDestroy() {
    clearInterval(this.timer)
  }
}
