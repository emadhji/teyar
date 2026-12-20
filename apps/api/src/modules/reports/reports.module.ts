import { Controller, Get, Module } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope, Roles } from '../auth/access'

@ApiBearerAuth()
@Controller()
class ReportsController {
  constructor(private db: Database) {}
  @Roles('ADMIN', 'ACCOUNTANT')
  @Get('reports')
  async reports(@Current() user: Principal) {
    const scope = meterScope(user)
    const [meters, invoices] = await this.db.$transaction([
      this.db.meter.groupBy({
        by: ['state'],
        orderBy: { state: 'asc' },
        where: scope,
        _count: true,
      }),
      this.db.invoice.groupBy({
        by: ['status'],
        orderBy: { status: 'asc' },
        where: { meter: scope },
        _count: true,
        _sum: { total: true, kwh: true },
      }),
    ])
    return { meters, invoices }
  }
  @Roles('ADMIN')
  @Get('audit-logs')
  logs() {
    return this.db.auditLog.findMany({ orderBy: { id: 'desc' }, take: 100 })
  }
}
@Module({ controllers: [ReportsController] })
export class ReportsModule {}
