import { confirm, Confirmation } from '../accounts/confirm'
import { notify } from '../accounts/notify'
import {
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common'
import { ApiBearerAuth, ApiProperty } from '@nestjs/swagger'
import { IsOptional, IsIn, IsInt, IsUUID, Max, Min } from 'class-validator'
import { Prisma } from '@prisma/client'
import type { Principal } from '@teyar/shared-types'
import { Database } from '../../database/database.module'
import { Current, historyScope, Roles } from '../auth/access'
import { DemoGateway } from '../../integrations/payment-gateway'

class Topup extends Confirmation {
  @IsOptional() @IsIn(['wallet', 'card', 'voucher']) method?: 'wallet' | 'card' | 'voucher'
  @ApiProperty() @IsInt() @Min(1) @Max(1000000) amount!: number
  @ApiProperty() @IsUUID() requestId!: string
}

@ApiBearerAuth()
@Controller()
class FinanceController {
  constructor(
    private db: Database,
    private gateway: DemoGateway,
  ) {}
  @Get('wallet')
  @Roles('SUBSCRIBER')
  wallet(@Current() user: Principal) {
    return this.db.wallet.findUnique({
      where: { subscriberId: user.id },
      include: {
        entries: {
          orderBy: { id: 'desc' },
          take: 100,
          include: {
            payment: true,
            refund: { select: { objectionId: true, payment: { select: { invoiceId: true } } } },
          },
        },
      },
    })
  }
  @Post('wallet/topups')
  @Roles('SUBSCRIBER')
  async topup(@Current() user: Principal, @Body() body: Topup) {
    await confirm(this.db, user.id, body.password)
    const reference = this.gateway.authorize(user.id, body.requestId)
    try {
      return await this.db.$transaction(async (tx) => {
        const { balance } = await tx.wallet.update({
          where: { subscriberId: user.id },
          data: { balance: { increment: body.amount } },
        })
        const entry = await tx.walletTransaction.create({
          data: {
            kind: 'TOPUP',
            method: body.method
              ? {
                  wallet: 'محفظة إلكترونية تجريبية',
                  card: 'بطاقة تجريبية',
                  voucher: 'قسيمة تجريبية',
                }[body.method]
              : null,
            walletId: user.id,
            actorId: user.id,
            amount: body.amount,
            balanceAfter: balance,
            reference,
          },
        })
        await tx.auditLog.create({
          data: { actorId: user.id, action: 'TOPUP', target: 'entry:' + entry.id },
        })
        await notify(tx, user.id, 'notifyFinance', 'تم شحن المحفظة بمبلغ ' + body.amount + ' ل.س')
        return entry
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
        throw new ConflictException('Duplicate request')
      throw error
    }
  }
  @Get('payments')
  payments(@Current() user: Principal) {
    return this.db.payment.findMany({
      where: { invoice: historyScope(user) },
      include: { entry: { select: { amount: true } }, refund: true },
      orderBy: { paidAt: 'desc' },
    })
  }
  @Post('invoices/:id/pay')
  @Roles('SUBSCRIBER')
  async pay(
    @Current() user: Principal,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Confirmation,
  ) {
    await confirm(this.db, user.id, body.password)
    return this.db.$transaction(async (tx) => {
      // Claim the invoice first. Any failed debit rolls this status change back.
      const [bill] = await tx.invoice.updateManyAndReturn({
        where: { id, status: 'ISSUED', assignment: { subscriberId: user.id }, total: { gt: 0 } },
        data: { status: 'PAID' },
      })
      if (!bill) throw new NotFoundException('No payable invoice')
      const [wallet] = await tx.wallet.updateManyAndReturn({
        where: { subscriberId: user.id, balance: { gte: bill.total } },
        data: { balance: { decrement: bill.total } },
      })
      if (!wallet) throw new ConflictException('Insufficient funds')
      const entry = await tx.walletTransaction.create({
        data: {
          walletId: user.id,
          actorId: user.id,
          kind: 'PAYMENT',
          amount: bill.total,
          balanceAfter: wallet.balance,
          reference: 'invoice:' + id,
        },
      })
      const payment = await tx.payment.create({ data: { invoiceId: id, entryId: entry.id } })
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'PAY', target: 'invoice:' + id },
      })
      await notify(
        tx,
        user.id,
        'notifyFinance',
        'تم تسديد فاتورة العداد ' + bill.meterNo + ' للدورة ' + bill.cycleId,
      )
      return payment
    })
  }
}
@Module({ controllers: [FinanceController], providers: [DemoGateway] })
export class FinanceModule {}
