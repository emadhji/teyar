import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'
const meta = {
  component: Button,
  title: 'العناصر/الأزرار',
  tags: ['autodocs'],
  args: { children: 'تسجيل الدخول' },
  argTypes: {
    variant: { options: ['primary', 'secondary', 'danger', 'ghost'], control: 'select' },
  },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>
export const Primary: Story = {}
export const Secondary: Story = { args: { variant: 'secondary' } }
export const Danger: Story = { args: { variant: 'danger', children: 'حذف' } }
export const Loading: Story = { args: { loading: true } }
export const Disabled: Story = { args: { disabled: true } }
