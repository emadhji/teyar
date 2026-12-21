import {
  Body,
  ConflictException,
  Controller,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common'
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger'
import { Prisma } from '@prisma/client'
import { IsIn, IsString, Length } from 'class-validator'
import { Transform } from 'class-transformer'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, meterScope, Roles } from '../auth/access'
import { confirm, Confirmation } from '../accounts/confirm'
import { notify } from '../accounts/notify'
import { refundPayment } from '../finance/refund'

class Decision extends Confirmation {
  @ApiProperty({ enum: ['RESOLVE', 'REJECT', 'REFUND'] })
  @IsIn(['RESOLVE', 'REJECT', 'REFUND'])
  action!: 'RESOLVE' | 'REJECT' | 'REFUND'
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(5, 1000)
  reason!: string
}
@ApiBearerAuth()
@Roles('ACCOUNTANT', 'ADMIN')
@Controller('objections')
export class DecisionsController {
  constructor(private db: Database) {}
  @Post(':id/start')
  start(@Current() user: Principal, @Param('id', ParseIntPipe) id: number) {
    return this.transition(user, id)
  }
  @Post(':id/decide')
  async decide(
    @Current() user: Principal,
    @Param('id', ParseIntPipe) id: number,
    @Body() input: Decision,
  ) {
    await confirm(this.db, user.id, input.password)
    return this.transition(user, id, input)
  }
  private async transition(user: Principal, id: number, input?: Decision) {
    const action = input?.action ?? 'START'
    const label = {
      START: 'قيد المعالجة',
      RESOLVE: 'تمت المعالجة دون استرداد',
      REJECT: 'رُفض الاعتراض',
      REFUND: 'تمت الموافقة على الاسترداد الكامل',
    }[action]
    try {
      return await this.db.$transaction(async (tx) => {
        const result = await tx.objection.updateMany({
          where: {
            id,
            state: input ? 'IN_PROGRESS' : 'OPEN',
            invoice: { meter: meterScope(user) },
          },
          data: {
            state: !input ? 'IN_PROGRESS' : action === 'REJECT' ? 'REJECTED' : 'RESOLVED',
            decision: input ? label + ' · ' + input.reason : null,
          },
        })
        if (!result.count) throw new NotFoundException('No eligible objection')
        const ticket = await tx.objection.findUniqueOrThrow({
          where: { id },
          include: { invoice: { select: { assignment: { select: { subscriberId: true } } } } },
        })
        if (action === 'REFUND') await refundPayment(tx, user.id, id, ticket.invoiceId)
        await tx.auditLog.create({
          data: { actorId: user.id, action: 'OBJECTION_' + action, target: 'objection:' + id },
        })
        await notify(
          tx,
          ticket.invoice.assignment.subscriberId,
          'notifySupport',
          'الاعتراض رقم ' + id + ' · ' + label,
        )
        return { id, state: ticket.state }
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ConflictException('No refundable payment')
      throw error
    }
  }
}
