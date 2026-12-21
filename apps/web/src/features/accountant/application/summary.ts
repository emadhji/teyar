import type { Invoice, Region } from '../domain/models'
export function totals(bills: Invoice[]) {
  let issued = 0,
    paid = 0,
    refunded = 0
  for (const b of bills) {
    if (b.status === 'DRAFT' || b.status === 'REVIEW') continue
    issued += b.total
    if (b.payment) paid += b.total
    if (b.payment?.refund) refunded += b.total
  }
  return { issued, paid, refunded, outstanding: issued - paid, net: paid - refunded }
}
export function comparison(b: Invoice, bills: Invoice[]) {
  const previous = bills
    .filter(
      (i) =>
        i.assignmentId === b.assignmentId &&
        i.meterNo === b.meterNo &&
        i.cycle.endsAt <= b.cycle.startsAt,
    )
    .sort((a, b) => b.cycle.endsAt.localeCompare(a.cycle.endsAt))
    .slice(0, 3)
  if (previous.length !== 3) return null
  const average = previous.reduce((v, i) => v + Number(i.kwh), 0) / 3
  return { average, change: average > 0 ? Math.round((Number(b.kwh) / average - 1) * 100) : null }
}
export function owner(data: Region, meterNo: string) {
  const meter = data.meters.find((m) => m.number === meterNo)
  const customer = data.subscribers.find((s) => s.id === meter?.subscriberId)
  return customer ? customer.user.name + ' · ' + customer.accountNo : '—'
}
export function movements(bills: Invoice[]) {
  return bills
    .flatMap((b) => {
      const p = b.payment
      if (!p) return []
      const receipt = { bill: b, at: p.paidAt, kind: 'سداد', amount: b.total, reference: p.receipt }
      return p.refund
        ? [
            receipt,
            {
              ...receipt,
              at: p.refund.createdAt,
              amount: -b.total,
              kind: 'استرداد',
              reference: 'حركة ' + p.refund.entryId,
            },
          ]
        : [receipt]
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}
export function monthlyCash(bills: Invoice[]) {
  const months = new Map<string, { month: string; paid: number; refunded: number; net: number }>()
  for (const { at, amount } of movements(bills)) {
    const month = at.slice(0, 7)
    const row = months.get(month) ?? { month, paid: 0, refunded: 0, net: 0 }
    if (amount < 0) row.refunded -= amount
    else row.paid += amount
    row.net += amount
    months.set(month, row)
  }
  return [...months.values()]
}
