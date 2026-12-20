import type { Meta, StoryObj } from '@storybook/react-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { UsageSummary } from './energy/EnergyPanel'
import { TicketTimeline } from './support/Tickets'
import { BillList } from './billing/Invoices'
import '@/shared/design-system/portal.css'
const client = new QueryClient()
const cycle = { id: '2026-04', startsAt: '2026-04-01', endsAt: '2026-05-01', dueAt: '2026-05-15' }
const meta = {
  title: 'Subscriber/Portal',
  decorators: [
    (Story) => (
      <MemoryRouter>
        <QueryClientProvider client={client}>
          <Story />
        </QueryClientProvider>
      </MemoryRouter>
    ),
  ],
} satisfies Meta
export default meta
export const BudgetWarning: StoryObj = {
  render: () => (
    <UsageSummary
      meter={{
        number: '100234',
        area: { name: 'حلب' },
        state: 'ONLINE',
        readings: [],
        budget: 30000,
        tariff: { name: 'منزلي', tiers: [] },
      }}
      data={{
        current: cycle,
        month: cycle.id,
        monthTotal: 225,
        days: [],
        last: { date: '2026-04-30', kwh: 7, reading: '325' },
        estimate: { state: 'COMPLETE', total: 25000, kwh: '225' },
        change: 12,
      }}
    />
  ),
}
export const Bills: StoryObj = {
  render: () => (
    <BillList
      bills={[
        {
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
        },
      ]}
    />
  ),
}
export const Objection: StoryObj = {
  render: () => (
    <TicketTimeline
      ticket={{
        id: 1,
        invoiceId: 1,
        createdAt: cycle.endsAt,
        state: 'IN_PROGRESS',
        reason: 'أطلب مراجعة القراءة النهائية',
        decision: null,
        history: [
          { at: cycle.endsAt, state: 'OPEN', decision: null },
          { at: '2026-05-02', state: 'IN_PROGRESS', decision: null },
        ],
      }}
    />
  ),
}
