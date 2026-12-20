import { useState } from 'react'
import { Badge } from '@/shared/components/ui/Badge'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { SearchInput } from '@/shared/components/forms/SearchInput'
import { date, money, number } from '@/shared/format'
import { InvoiceTable } from './InvoiceTable'
import type { Overview } from '../application/loadOverview'
export function RecordsPage({ page, data }: { page: string; data: Overview }) {
  const [text, set] = useState('')
  const match = (s: string) => s.includes(text.trim())
  const wallet = data.wallet
  if (page === 'wallet' && wallet)
    return (
      <Card>
        <h2>الرصيد المتاح · {money(wallet.balance)}</h2>
        <DataTable
          columns={['التاريخ', 'الحركة', 'القيمة', 'الرصيد بعدها']}
          rows={wallet.entries.map((e) => [
            date(e.createdAt),
            { TOPUP: 'شحن', REFUND: 'استرداد', PAYMENT: 'سداد' }[e.kind],
            money(e.amount),
            money(e.balanceAfter),
          ])}
        />
      </Card>
    )
  return (
    <Card>
      <SearchInput
        label="البحث برقم العداد"
        value={text}
        onChange={(e) => set(e.target.value)}
        placeholder="رقم العداد"
      />
      {page === 'meters' ? (
        <DataTable
          key={text}
          columns={['رقم العداد', 'المنطقة', 'الحالة', 'القراءة التراكمية (ك.و.س)', 'آخر قراءة']}
          rows={data.meters
            .filter((m) => match(m.number))
            .map((m) => [
              m.number,
              m.area.name,
              <Badge tone={m.state === 'ONLINE' ? 'positive' : 'negative'}>
                {m.state === 'ONLINE' ? 'متصل' : 'غير متصل'}
              </Badge>,
              m.readings.length ? number(Number(m.readings[0].kwh)) : '—',
              m.readings.length ? date(m.readings[0].measuredAt) : '—',
            ])}
        />
      ) : (
        <InvoiceTable key={text} invoices={data.invoices.filter((i) => match(i.meterNo))} />
      )}
    </Card>
  )
}
