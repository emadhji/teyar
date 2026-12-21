import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { Length, IsIn, Matches } from 'class-validator'
import type { Principal } from '@teyar/shared-types'
import { Current, Roles, meterScope } from '../auth/access'
import { Database } from '../../database/database.module'
import { Confirmation, confirm } from './confirm'
import { notify } from './notify'

class RequestEnd extends Confirmation {
  @Length(3, 500) @Matches(/\S/) reason!: string
}
class ReviewEnd {
  @IsIn(['APPROVED', 'REJECTED']) state!: 'APPROVED' | 'REJECTED'
  @Length(0, 500) decision!: string
}
const details = {
  subscriber: { select: { accountNo: true, user: { select: { name: true } } } },
  meter: { select: { area: { select: { name: true } } } },
  readings: { orderBy: { measuredAt: 'desc' }, take: 1, select: { kwh: true, measuredAt: true } },
  invoices: { where: { status: { not: 'PAID' } }, select: { status: true, total: true } },
  _count: { select: { faults: { where: { cause: { not: null }, restoredAt: null } } } },
} satisfies Prisma.MeterAssignmentInclude

async function check(tx: Prisma.TransactionClient, id: number) {
  const a = await tx.meterAssignment.findUniqueOrThrow({
    where: { id, endedAt: null },
    include: details,
  })
  if (a.invoices.length) throw new ConflictException('BILLING_PENDING')
  if (a._count.faults) throw new ConflictException('MAINTENANCE_PENDING')
  if (
    await tx.objection.count({
      where: { invoice: { assignmentId: id }, state: { in: ['OPEN', 'IN_PROGRESS'] } },
    })
  )
    throw new ConflictException('OBJECTION_PENDING')
  return a
}
@Controller()
export class AssignmentsController {
  constructor(private db: Database) {}
  private async write<T>(run: (tx: Prisma.TransactionClient) => Promise<T>) {
    try {
      return await this.db.$transaction(run, { isolationLevel: 'Serializable' })
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2002', 'P2025', 'P2034'].includes(e.code)
      )
        throw new ConflictException()
      throw e
    }
  }
  @Roles('ADMIN', 'SUBSCRIBER')
  @Get('unlinks')
  list(@Current() user: Principal) {
    return this.db.unlinkRequest.findMany({
      where: user.role === 'ADMIN' ? {} : { assignment: { subscriberId: user.id } },
      orderBy: { id: 'desc' },
      include: { assignment: { include: details } },
    })
  }
  @Roles('SUBSCRIBER')
  @Post('assignments/:id/unlink')
  async request(
    @Current() user: Principal,
    @Param('id', ParseIntPipe) id: number,
    @Body() b: RequestEnd,
  ) {
    await confirm(this.db, user.id, b.password)
    if (b.reason.trim().length < 3) throw new BadRequestException()
    return this.write(async (tx) => {
      if (
        !(await tx.meterAssignment.count({ where: { id, subscriberId: user.id, endedAt: null } }))
      )
        throw new NotFoundException()
      const a = await check(tx, id)
      const row = await tx.unlinkRequest.create({
        data: { assignmentId: id, reason: b.reason.trim() },
      })
      const admins = await tx.user.findMany({
        where: { role: 'ADMIN', active: true },
        select: { id: true },
      })
      await tx.notification.createMany({
        data: admins.map((u) => ({ userId: u.id, message: 'طلب فك ارتباط العداد ' + a.meterNo })),
      })
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'REQUEST_UNLINK', target: 'unlink:' + row.id },
      })
      return row
    })
  }
  @Roles('ADMIN')
  @Post('unlinks/:id')
  review(@Current() user: Principal, @Param('id', ParseIntPipe) id: number, @Body() b: ReviewEnd) {
    const approve = b.state === 'APPROVED',
      decision = b.decision.trim()
    if (!approve && decision.length < 3) throw new BadRequestException()
    return this.write(async (tx) => {
      const now = new Date()
      const row = await tx.unlinkRequest.update({
        where: { id, state: 'PENDING' },
        data: { state: b.state, decision, reviewerId: user.id, decidedAt: now },
        include: { assignment: true },
      })
      const { subscriberId, meterNo } = row.assignment
      if (approve) {
        await check(tx, row.assignmentId)
        await tx.meterAssignment.update({
          where: { id: row.assignmentId, endedAt: null },
          data: { endedAt: now },
        })
        await tx.meter.update({
          where: { number: meterNo, subscriberId },
          data: { subscriberId: null, budget: null },
        })
      }
      await tx.notification.create({
        data: {
          userId: subscriberId,
          message: approve
            ? 'تم فك ارتباط العداد ' + meterNo
            : 'رُفض فك ارتباط العداد ' + meterNo + ' · ' + decision,
        },
      })
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'UNLINK_' + b.state,
          target: 'unlink:' + id + '/meter:' + meterNo,
        },
      })
      return { state: b.state }
    })
  }
  @Roles('ACCOUNTANT', 'ADMIN')
  @Post('invoices/:id/remind')
  remind(@Current() user: Principal, @Param('id', ParseIntPipe) id: number) {
    return this.write(async (tx) => {
      const bill = await tx.invoice.update({
        where: {
          id,
          status: 'ISSUED',
          meter: meterScope(user),
          assignment: { subscriber: { user: { notifyFinance: true } } },
          OR: [{ remindedAt: null }, { remindedAt: { lte: new Date(Date.now() - 86400000) } }],
        },
        data: { remindedAt: new Date() },
        include: { assignment: true },
      })
      await notify(
        tx,
        bill.assignment.subscriberId,
        'notifyFinance',
        'تذكير بسداد الفاتورة ' + id + ' للعداد ' + bill.meterNo + ' بقيمة ' + bill.total + ' ل.س',
      )
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'REMIND', target: 'invoice:' + id },
      })
      return { sent: true }
    })
  }
}
