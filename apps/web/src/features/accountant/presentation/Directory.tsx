import { money } from '@/shared/format'
import { Select } from '@/shared/components/forms/Select'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { Input } from '@/shared/components/forms/Input'
import { Customer } from '@/features/onboarding/presentation/Customer'
import type { Region } from '../domain/models'
export function Directory({ data }: { data: Region }) {
  const [params] = useSearchParams()
  const [search, filter] = useState('')
  const [debt, set] = useState('')
  const balances = new Map<number, number>()
  for (const b of data.bills)
    if (b.status === 'ISSUED' && b.assignment) {
      const id = b.assignment.subscriberId
      balances.set(id, (balances.get(id) ?? 0) + b.total)
    }
  const id = Number(params.get('id'))
  if (id)
    return (
      <>
        <Link className="text-link" to="/accountant/subscribers">
          العودة إلى المشتركين
        </Link>
        <Customer key={id} id={id} />
      </>
    )
  const rows = data.subscribers
    .map((s) => ({
      ...s,
      due: balances.get(s.id) ?? 0,
      meters: data.meters
        .filter((m) => m.subscriberId === s.id)
        .map((m) => m.number)
        .join('، '),
    }))
    .filter((s) => !debt || (debt === 'due' ? s.due > 0 : s.due === 0))
    .filter((s) => [s.accountNo, s.user.name, s.meters].some((v) => v.includes(search.trim())))
  return (
    <Card className="stack">
      <h2>مشتركو منطقة {data.regionName}</h2>
      <Input
        label="بحث بالاسم أو رقم الحساب أو العداد"
        value={search}
        onChange={(e) => filter(e.target.value)}
      />
      <Select label="المديونية" value={debt} onChange={(e) => set(e.target.value)}>
        <option value="">كل المشتركين</option>
        <option value="due">عليهم مستحقات</option>
        <option value="clear">بلا مستحقات</option>
      </Select>
      <DataTable
        key={search + debt}
        columns={[
          'المشترك',
          'رقم الحساب',
          'منطقة الحساب',
          'عدادات المنطقة',
          'المستحقات',
          'التفاصيل',
        ]}
        rows={rows.map((s) => [
          s.user.name,
          s.accountNo,
          s.user.area?.name || 'غير محددة',
          s.meters || '—',
          money(s.due),
          <Link className="text-link" to={'?id=' + s.id}>
            ملف المشترك
          </Link>,
        ])}
      />
    </Card>
  )
}
