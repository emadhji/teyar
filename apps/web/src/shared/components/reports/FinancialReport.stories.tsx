import type { Meta, StoryObj } from '@storybook/react-vite'
import { FinancialReport } from './FinancialReport'
import '@/shared/design-system/portal.css'
const meta = { title: 'Reports/Comparison', component: FinancialReport } satisfies Meta<
  typeof FinancialReport
>
export default meta
const rows = [
  { label: 'الفرقان', issued: 90000, paid: 60000, net: 50000, refunded: 10000, outstanding: 30000 },
  { label: 'الحمدانية', issued: 130000, paid: 80000, net: 80000, refunded: 0, outstanding: 50000 },
]
export const Comparison: StoryObj<typeof meta> = {
  args: {
    rows,
    title: 'مقارنة المناطق',
    scope: 'جميع الدورات',
    columns: ['المنطقة', 'قيمة الفواتير', 'الصافي'],
    values: rows.map((r) => [r.label, r.issued, r.net]),
    printable: false,
  },
}
