import { ConflictException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { notify } from '../accounts/notify'

// The caller claims the objection and checks staff scope in this same transaction.
export async function refundPayment(
  tx: Prisma.TransactionClient,
  actorId: number,
  objectionId: number,
  invoiceId: number,
) {
  const payment = await tx.payment.findUnique({
    where: { invoiceId },
    include: { entry: true, refund: true, invoice: true },
  })
  if (
    !payment ||
    payment.refund ||
    payment.invoice.status !== 'PAID' ||
    payment.entry.kind !== 'PAYMENT' ||
    payment.invoice.total !== payment.entry.amount
  )
    throw new ConflictException('No refundable payment')
  const { amount, walletId } = payment.entry
  const { balance } = await tx.wallet.update({
    where: { subscriberId: walletId },
    data: { balance: { increment: amount } },
  })
  // A unique reference and the payment primary key arbitrate concurrent objections.
  const entry = await tx.walletTransaction.create({
    data: {
      kind: 'REFUND',
      amount,
      walletId,
      actorId,
      balanceAfter: balance,
      reference: 'refund:' + payment.id,
    },
  })
  await tx.refund.create({ data: { paymentId: payment.id, entryId: entry.id, objectionId } })
  await tx.auditLog.create({ data: { actorId, action: 'REFUND', target: 'entry:' + entry.id } })
  await notify(
    tx,
    walletId,
    'notifyFinance',
    'أُعيد مبلغ ' + amount + ' ل.س إلى محفظتك عن الفاتورة رقم ' + invoiceId,
  )
}
