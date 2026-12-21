import type { Bill, Entry } from '../../domain/models'
import { date, money, number } from '@/shared/format'
export interface DocumentData {
  invoiceId?: number
  title: string
  file: string
  lines: [string, string][]
  total: number
}
export function status(b: Bill) {
  if (b.payment?.refund) return 'مستردة'
  return b.status === 'PAID'
    ? 'مدفوعة'
    : b.cycle.dueAt.slice(0, 10) < new Date().toISOString().slice(0, 10)
      ? 'متأخرة'
      : 'مستحقة'
}
export function billDocument(b: Bill, receipt = false): DocumentData {
  const payment = receipt ? b.payment : null
  return {
    invoiceId: b.id,
    title: payment ? 'إيصال سداد' : 'فاتورة كهرباء',
    file: (payment ? 'receipt-' : 'invoice-') + b.id,
    total: b.total,
    lines: [
      ['رقم الفاتورة', String(b.id)],
      ...(b.assignment
        ? [['رقم الحساب', b.assignment.subscriber.accountNo] as [string, string]]
        : []),
      ...(b.meter ? [['منطقة الخدمة', b.meter.area.name] as [string, string]] : []),
      ['رقم العداد', b.meterNo],
      ['الدورة', b.cycleId],
      ...((payment
        ? [
            ['رقم الإيصال', payment.receipt],
            ['تاريخ السداد', date(payment.paidAt)],
            ['طريقة الدفع', 'المحفظة الإلكترونية'],
            ...(payment.refund ? [['تاريخ الاسترداد الكامل', date(payment.refund.createdAt)]] : []),
          ]
        : [
            ['تاريخ الإصدار', date(b.issuedAt)],
            ['تاريخ الاستحقاق', date(b.cycle.dueAt)],
            ['الحالة', status(b)],
            ['القراءة السابقة', b.opening.kwh],
            ['القراءة النهائية', b.closing.kwh],
            ['الاستهلاك', b.kwh + ' ك.و.س'],
            ...b.items.map((item, i) => [
              'الشريحة ' + (i + 1),
              number(Number(item.kwh)) + ' × ' + number(item.price) + ' = ' + money(item.amount),
            ]),
          ]) as [string, string][]),
    ],
  }
}
export const entryName = { TOPUP: 'شحن', PAYMENT: 'سداد', REFUND: 'استرداد' }
export function transactionDocument(e: Entry): DocumentData {
  return {
    invoiceId: e.payment?.invoiceId ?? e.refund?.payment.invoiceId,
    title: 'إيصال ' + entryName[e.kind],
    file: 'transaction-' + e.id,
    total: e.amount,
    lines: [
      ['رقم الحركة', String(e.id)],
      ...(e.method ? [['طريقة الشحن', e.method] as [string, string]] : []),
      ['التاريخ', date(e.createdAt)],
      ['الرصيد بعد الحركة', money(e.balanceAfter)],
      ...(e.refund
        ? ([
            ['رقم الفاتورة', String(e.refund.payment.invoiceId)],
            ['رقم الاعتراض', String(e.refund.objectionId)],
          ] as [string, string][])
        : []),
      ...(e.payment
        ? ([
            ['رقم الفاتورة', String(e.payment.invoiceId)],
            ['رقم الإيصال', e.payment.receipt],
          ] as [string, string][])
        : []),
    ],
  }
}
