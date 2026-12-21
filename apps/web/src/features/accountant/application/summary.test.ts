import { it, expect } from 'vitest'
import type { Invoice } from '../domain/models'
import { monthlyCash, totals, comparison, movements } from './summary'
const cycle = { id: '2026-04', startsAt: '2026-04-01', endsAt: '2026-05-01', dueAt: '2026-05-15' }
const base: Invoice = {
  id: 1,
  meterNo: '100234',
  cycle,
  cycleId: cycle.id,
  issuedAt: cycle.endsAt,
  opening: { measuredAt: cycle.startsAt, kwh: '100' },
  closing: { measuredAt: cycle.endsAt, kwh: '325' },
  status: 'ISSUED',
  total: 25000,
  kwh: '225',
  items: [],
  payment: null,
  reviewNote: null,
  reviewedAt: null,
}
const payment = { id: 1, invoiceId: 1, receipt: 'demo', paidAt: '2026-05-02' }
const refund = { createdAt: '2026-05-04', entryId: 3, objectionId: 1 }
it('excludes pending invoices and does not reopen refunded debt', () => {
  expect(
    totals([
      base,
      { ...base, status: 'REVIEW' },
      { ...base, status: 'DRAFT' },
      { ...base, status: 'PAID', payment },
      { ...base, status: 'PAID', payment: { ...payment, refund } },
    ]),
  ).toEqual({ issued: 75000, paid: 50000, refunded: 25000, outstanding: 25000, net: 25000 })
})
it('lists both financial movements on their transaction dates', () => {
  expect(
    movements([{ ...base, status: 'PAID', payment: { ...payment, refund } }]).map((r) => [
      r.at,
      r.amount,
    ]),
  ).toEqual([
    ['2026-05-04', -25000],
    ['2026-05-02', 25000],
  ])
})
it('compares only the last three earlier cycles for the selected meter', () => {
  const prior = [1, 2, 3, 4].map((i) => ({
    ...base,
    kwh: i === 1 ? '500' : '100',
    cycle: { ...cycle, endsAt: '2026-0' + i + '-01' },
  }))
  expect(comparison(base, [...prior, base, { ...prior[3], meterNo: 'other', kwh: '400' }])).toEqual(
    { average: 100, change: 125 },
  )
  expect(comparison(base, prior.slice(2))).toBeNull()
})
it('reports refunds in their own UTC month independently of billing cycle', () => {
  expect(
    monthlyCash([
      {
        ...base,
        status: 'PAID',
        payment: { ...payment, refund: { ...refund, createdAt: '2026-06-01' } },
      },
      { ...base, status: 'PAID', payment },
    ]),
  ).toEqual([
    { month: '2026-06', paid: 0, refunded: 25000, net: -25000 },
    { month: '2026-05', paid: 50000, refunded: 0, net: 50000 },
  ])
})
