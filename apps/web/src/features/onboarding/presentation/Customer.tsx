import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { Select } from '@/shared/components/forms/Select'
import { Skeleton, ErrorState } from '@/shared/components/feedback/States'
import { money, date } from '@/shared/format'
import { onboarding } from '../infrastructure/service'
import type { Customer as Profile } from '../domain/models'
import './links.css'
const kinds = { TOPUP: 'شحن', PAYMENT: 'سداد', REFUND: 'استرداد' }
function Statement({ profile: p }: { profile: Profile }) {
  const [kind, set] = useState('')
  const rows = p.entries.filter((e) => !kind || e.kind === kind)
  return (
    <Card className="stack customer">
      <div className="between">
        <h2>مصادر الدفعات وحركات المحفظة</h2>
        <Select label="نوع الحركة" value={kind} onChange={(e) => set(e.target.value)}>
          <option value="">كل الحركات</option>
          {Object.entries(kinds)
            .filter(([k]) => p.wallet || k !== 'TOPUP')
            .map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
        </Select>
      </div>
      {!p.wallet && <small>يعرض الكشف السداد والاسترداد لعدادات منطقتك فقط.</small>}
      {!rows.length ? (
        <p>لا توجد حركات مالية مطابقة.</p>
      ) : (
        <DataTable
          key={kind}
          columns={[
            'الحركة والمبلغ',
            'المصدر والمنفّذ',
            'الفاتورة والدورة',
            'العداد والمنطقة',
            'التوقيت المحلي',
            'الإيصال والمرجع',
          ]}
          rows={rows.map((e) => [
            <>
              <b>{kinds[e.kind]}</b>
              <small>{money(Math.abs(e.amount))}</small>
            </>,
            <>
              {e.source}
              <small>نفّذها {e.actor}</small>
            </>,
            e.invoiceId ? (
              <>
                فاتورة {e.invoiceId}
                <small>{e.cycle}</small>
              </>
            ) : (
              '—'
            ),
            e.meter ? (
              <>
                {e.meter}
                <small>{e.area}</small>
              </>
            ) : (
              '—'
            ),
            new Date(e.createdAt).toLocaleString('ar-SY-u-nu-latn', {
              dateStyle: 'short',
              timeStyle: 'short',
            }),
            <>
              {e.receipt && <bdi className="reference">{e.receipt}</bdi>}
              <bdi className="reference">{e.reference}</bdi>
            </>,
          ])}
        />
      )}
    </Card>
  )
}
export function Customer({ id }: { id: number }) {
  const query = useQuery({
    queryKey: ['customer', id],
    queryFn: () => onboarding.customer(id),
    refetchOnMount: 'always',
  })
  if (query.isPending) return <Skeleton />
  if (query.isError) return <ErrorState retry={query.refetch} />
  const p = query.data
  return (
    <>
      <Card className="stack customer">
        <div className="between">
          <h2>{p.user.name}</h2>
          {p.wallet && <strong>رصيد المحفظة · {money(p.wallet.balance)}</strong>}
        </div>
        <div className="identity">
          <div>
            رقم الحساب
            <b>
              <bdi>{p.accountNo}</bdi>
            </b>
          </div>
          <div>
            منطقة الحساب<b>{p.user.area?.name ?? 'غير محددة'}</b>
          </div>
          <div>
            الهاتف
            <b>
              <bdi>{p.user.phone || '—'}</bdi>
            </b>
          </div>
          <div>
            البريد الإلكتروني
            <b>
              <bdi>{p.user.email}</bdi>
            </b>
          </div>
        </div>
        <h3>العدادات ومناطق الخدمة</h3>
        {p.meters.length ? (
          p.meters.map((m) => (
            <div className="between" key={m.number}>
              <b>عداد {m.number}</b>
              <span>
                {m.area.name} · {m.tariff.name}
              </span>
            </div>
          ))
        ) : (
          <p>{p.wallet ? 'لا يوجد عداد مرتبط بعد.' : 'لا يوجد عداد مرتبط في منطقتك.'}</p>
        )}
      </Card>
      <Card className="stack">
        <h2>سجل ارتباط العدادات</h2>
        {!p.assignments.length && <p>لا توجد ارتباطات سابقة</p>}
        {p.assignments.map((a) => (
          <div key={a.id} className="between">
            <b>عداد {a.meterNo}</b>
            <span>
              {a.startedAt ? date(a.startedAt) : 'بداية غير مسجلة'} ·{' '}
              {a.endedAt ? 'انتهى في ' + date(a.endedAt) : 'مرتبط حالياً'}
            </span>
          </div>
        ))}
      </Card>
      <Statement profile={p} />
    </>
  )
}
