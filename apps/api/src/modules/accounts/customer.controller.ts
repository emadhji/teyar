import { Controller, Get, NotFoundException, Param, ParseIntPipe } from '@nestjs/common'
import type { Principal } from '@teyar/shared-types'
import { Current, meterScope } from '../auth/access'
import { Database } from '../../database/database.module'
@Controller('customers')
export class CustomerController {
  constructor(private db: Database) {}
  @Get(':id')
  async detail(@Current() user: Principal, @Param('id', ParseIntPipe) id: number) {
    const staff = user.role === 'ACCOUNTANT'
    const scope = meterScope(user)
    if (user.role === 'SUBSCRIBER' && id !== user.id) throw new NotFoundException()
    const owner = await this.db.subscriber.findFirst({
      where: {
        id,
        ...(staff
          ? {
              OR: [
                { user: { areaId: user.areaId ?? -1 } },
                { meters: { some: scope } },
                { assignments: { some: { meter: scope } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        accountNo: true,
        user: {
          select: { name: true, phone: true, email: true, area: { select: { name: true } } },
        },
        meters: {
          where: scope,
          select: {
            number: true,
            area: { select: { name: true } },
            tariff: { select: { name: true } },
          },
        },
        assignments: {
          where: staff ? { meter: scope } : {},
          orderBy: { id: 'desc' },
          select: { id: true, meterNo: true, startedAt: true, endedAt: true },
        },
        wallet: staff ? false : { select: { balance: true } },
      },
    })
    if (!owner) throw new NotFoundException()
    const payment = {
      select: {
        receipt: true,
        invoice: {
          select: {
            id: true,
            cycleId: true,
            meterNo: true,
            meter: { select: { area: { select: { name: true } } } },
          },
        },
      },
    }
    const entries = await this.db.walletTransaction.findMany({
      where: {
        walletId: id,
        ...(staff
          ? {
              OR: [
                { payment: { invoice: { meter: scope } } },
                { refund: { payment: { invoice: { meter: scope } } } },
              ],
            }
          : {}),
      },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        reference: true,
        method: true,
        kind: true,
        amount: true,
        createdAt: true,
        actor: { select: { name: true } },
        payment,
        refund: { select: { objectionId: true, payment } },
      },
    })
    return {
      ...owner,
      entries: entries.map((e) => {
        const p = e.payment ?? e.refund?.payment
        return {
          id: e.id,
          kind: e.kind,
          amount: e.amount,
          createdAt: e.createdAt,
          actor: e.actor.name,
          reference: e.reference,
          source:
            e.kind === 'TOPUP'
              ? e.reference.startsWith('demo:')
                ? (e.method ?? 'بوابة الشحن التجريبية')
                : 'شحن المحفظة'
              : e.kind === 'REFUND'
                ? 'استرداد عن اعتراض ' + e.refund?.objectionId
                : 'المحفظة الإلكترونية',
          receipt: p?.receipt,
          invoiceId: p?.invoice.id,
          cycle: p?.invoice.cycleId,
          meter: p?.invoice.meterNo,
          area: p?.invoice.meter.area.name,
        }
      }),
    }
  }
}
