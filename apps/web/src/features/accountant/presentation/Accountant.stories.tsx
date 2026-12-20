import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { InvoiceList } from './Invoices'
import { MoneyStats } from './Reports'
import type { Invoice } from '../domain/models'
import '@/shared/design-system/portal.css'
const cycle = { id: '2026-04', startsAt: '2026-04-01', endsAt: '2026-05-01', dueAt: '2026-05-15' }
const draft: Invoice = {
  id: 1,
  meterNo: '100234',
  cycle,
  cycleId: cycle.id,
  issuedAt: null,
  opening: { measuredAt: cycle.startsAt, kwh: '100' },
  closing: { measuredAt: cycle.endsAt, kwh: '325' },
  status: 'DRAFT',
  total: 25000,
  kwh: '225',
  items: [],
  payment: null,
  reviewNote: null,
  reviewedAt: null,
}
const meta = {
  title: 'Accountant/Region',
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta
export default meta
export const AwaitingAction: StoryObj = {
  render: () => (
    <InvoiceList rows={[draft, { ...draft, id: 2, meterNo: '100236', status: 'REVIEW' }]} />
  ),
}
export const RegionSummary: StoryObj = {
  render: () => <MoneyStats bills={[{ ...draft, issuedAt: cycle.endsAt, status: 'ISSUED' }]} />,
}
