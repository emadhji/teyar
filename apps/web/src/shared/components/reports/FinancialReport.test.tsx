// @vitest-environment jsdom
import { it, expect, afterEach } from 'vitest'
import { render, cleanup, fireEvent } from '@testing-library/react'
import { FinancialReport } from './FinancialReport'
afterEach(cleanup)
const rows = Array.from({ length: 18 }, (_, i) => ({
  label: 'منطقة ' + i,
  issued: 100,
  paid: 50,
  refunded: 10,
  net: 40,
  outstanding: 50,
}))
const report = (
  <FinancialReport
    title="المناطق"
    scope="كل المناطق"
    rows={rows}
    columns={['الاسم', 'المبلغ']}
    values={rows.map((r) => [r.label, r.issued])}
  />
)
it('prints all filtered rows while paginating the screen independently', () => {
  const view = render(report)
  const count = () => view.container.querySelectorAll('tbody tr').length
  expect(count()).toBe(8)
  fireEvent.click(view.getByText('التالي'))
  fireEvent.change(view.getByRole('combobox'), { target: { value: '16' } })
  expect(count()).toBe(16)
  expect(view.container.querySelector('tbody td')?.textContent).toBe('منطقة 0')
  expect(document.querySelectorAll('.report-sheet tbody tr').length).toBe(18)
})
it('switches to net receipts without altering report values', () => {
  const view = render(report)
  fireEvent.click(view.getByRole('button', { name: 'صافي التحصيل' }))
  expect(view.container.querySelector('.bar-row b')?.textContent).toBe('40 ل.س')
  expect(view.container.querySelector('tbody td:last-child')?.textContent).toBe('100')
})
