import { Controller, Get, Module, Param } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope } from '../auth/access'

@ApiBearerAuth()
@Controller('meters')
class MetersController {
  constructor(private db: Database) {}
  @Get()
  list(@Current() user: Principal) {
    return this.db.meter.findMany({
      where: meterScope(user),
      orderBy: { number: 'asc' },
      include: {
        area: true,
        faults: {
          where: { cause: { not: null } },
          orderBy: { id: 'desc' },
          select: {
            id: true,
            cause: true,
            outageAt: true,
            repairStartedAt: true,
            repairResult: true,
            restoredAt: true,
          },
        },
        tariff: { include: { tiers: { orderBy: { fromKwh: 'asc' } } } },
        readings: { orderBy: { measuredAt: 'desc' }, take: 1 },
      },
    })
  }
  @Get(':number/readings')
  history(@Current() user: Principal, @Param('number') meterNo: string) {
    return this.db.reading.findMany({
      where: { meterNo, meter: meterScope(user) },
      orderBy: { measuredAt: 'desc' },
      take: 366,
    })
  }
}
@Module({ controllers: [MetersController] })
export class MetersModule {}
