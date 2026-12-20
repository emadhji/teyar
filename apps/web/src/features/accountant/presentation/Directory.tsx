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
      meters: data.meters
        .filter((m) => m.subscriberId === s.id)
        .map((m) => m.number)
        .join('، '),
    }))
    .filter((s) => [s.accountNo, s.user.name, s.meters].some((v) => v.includes(search.trim())))
  return (
    <Card className="stack">
      <h2>مشتركو منطقة {data.regionName}</h2>
      <Input
        label="بحث بالاسم أو رقم الحساب أو العداد"
        value={search}
        onChange={(e) => filter(e.target.value)}
      />
      <DataTable
        key={search}
        columns={['المشترك', 'رقم الحساب', 'منطقة الحساب', 'عدادات المنطقة', 'التفاصيل']}
        rows={rows.map((s) => [
          s.user.name,
          s.accountNo,
          s.user.area?.name || 'غير محددة',
          s.meters || '—',
          <Link className="text-link" to={'?id=' + s.id}>
            ملف المشترك
          </Link>,
        ])}
      />
    </Card>
  )
}
