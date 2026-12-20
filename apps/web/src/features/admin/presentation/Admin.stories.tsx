import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import type { Data } from '../domain/models'
import { Overview, Audit } from './Operations'
import '@/shared/design-system/portal.css'
const sample: Data = {
  users: [],
  areas: [{ id: 1, name: 'الشهباء' }],
  meters: [],
  subscribers: [],
  cycles: [],
  tariffs: [],
  bills: [],
  tickets: [],
  faults: [],
  logs: [],
  settings: { reviewPercent: 50, notice: '' },
}
const meta = {
  title: 'Admin/Operations',
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta
export default meta
export const NewRegion: StoryObj = { render: () => <Overview data={sample} home /> }
export const EmptyAudit: StoryObj = { render: () => <Audit data={sample} /> }
