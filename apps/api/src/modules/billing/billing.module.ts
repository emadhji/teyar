import { notify } from '../accounts/notify'
import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common'
import { calculate } from './charges'
import { Transform } from 'class-transformer'
import { IsString, Length } from 'class-validator'
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope, Roles, historyScope } from '../auth/access'

class Review {
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(5, 1000)
  note!: string
}
@ApiBearerAuth()
@Controller()
class BillingController {
  constructor(private db: Database) {}
  @Get('cycles')
  cycles() {
    return this.db.billingCycle.findMany({ orderBy: { startsAt: 'desc' } })
  }
  @Get('tariffs')
  tariffs() {
    return this.db.tariff.findMany({ include: { tiers: { orderBy: { fromKwh: 'asc' } } } })
  }
  @Get('meters/:number/estimate/:cycle')
  async estimate(
    @Current() user: Principal,
    @Param('number') number: string,
    @Param('cycle') id: string,
  ) {
    const cycle = await this.db.billingCycle.findUnique({ where: { id } })
    if (!cycle) throw new NotFoundException()
    const meter = await this.db.meter.findFirst({
      where: { number, ...meterScope(user) },
      include: {
        tariff: { include: { tiers: { orderBy: { fromKwh: 'asc' } } } },
        readings: {
          where: {
            assignment: {
              endedAt: null,
              ...(user.role === 'SUBSCRIBER' ? { subscriberId: user.id } : {}),
            },
            measuredAt: { gte: cycle.startsAt, lte: cycle.endsAt },
          },
          orderBy: { measuredAt: 'asc' },
        },
      },
    })
    if (!meter) throw new NotFoundException()
    const first = meter.readings[0],
      last = meter.readings.at(-1)
    if (!first || !last || +first.measuredAt !== +cycle.startsAt || first.id === last.id)
      return { state: 'MISSING_DATA', kwh: null, total: null }
    const kwh = last.kwh.minus(first.kwh)
    return {
      state: +last.measuredAt === +cycle.endsAt ? 'COMPLETE' : 'PARTIAL',
      asOf: last.measuredAt,
      kwh,
      ...calculate(kwh, meter.tariff.tiers),
    }
  }
  @Get('invoices')
  invoices(@Current() user: Principal) {
    return this.db.invoice.findMany({
      where: {
        ...historyScope(user),
        status: user.role === 'SUBSCRIBER' ? { in: ['ISSUED', 'PAID'] } : undefined,
      },
      include: {
        assignment: {
          select: {
            subscriberId: true,
            subscriber: { select: { accountNo: true, user: { select: { name: true } } } },
          },
        },
        meter: { select: { area: { select: { name: true } } } },
        items: { orderBy: { id: 'asc' } },
        cycle: true,
        payment: { include: { refund: true } },
        opening: true,
        closing: true,
      },
      omit: { reviewNote: user.role === 'SUBSCRIBER', reviewedAt: user.role === 'SUBSCRIBER' },
      orderBy: [{ cycle: { endsAt: 'desc' } }, { id: 'asc' }],
    })
  }
  @Roles('ACCOUNTANT', 'ADMIN')
  @Post('invoices/:id/review')
  review(@Current() user: Principal, @Param('id', ParseIntPipe) id: number, @Body() body: Review) {
    return this.db.$transaction(async (tx) => {
      const result = await tx.invoice.updateMany({
        where: { id, status: 'REVIEW', meter: meterScope(user) },
        data: { status: 'DRAFT', reviewNote: body.note, reviewedAt: new Date() },
      })
      if (!result.count) throw new NotFoundException('No eligible review')
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'REVIEW', target: 'invoice:' + id },
      })
      return { id, status: 'DRAFT' }
    })
  }
  @Roles('ACCOUNTANT', 'ADMIN')
  @Post('invoices/:id/approve')
  approve(@Current() user: Principal, @Param('id', ParseIntPipe) id: number) {
    return this.db.$transaction(async (tx) => {
      const changed = await tx.invoice.updateMany({
        where: { id, status: 'DRAFT', meter: meterScope(user) },
        data: { status: 'ISSUED', approvedById: user.id, issuedAt: new Date() },
      })
      if (!changed.count) throw new NotFoundException('No eligible draft')
      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id },
        include: { assignment: true },
      })
      await notify(
        tx,
        invoice.assignment.subscriberId,
        'notifyFinance',
        'صدرت فاتورة العداد ' + invoice.meterNo + ' للدورة ' + invoice.cycleId,
      )
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'APPROVE', target: 'invoice:' + id },
      })
      return invoice
    })
  }
}
@Module({ controllers: [BillingController] })
export class BillingModule {}
