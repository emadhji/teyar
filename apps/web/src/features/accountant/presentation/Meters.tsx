import { meterStatus, statusLabel, statuses } from '@/shared/domain/meterStatus'
import { Input } from '@/shared/components/forms/Input'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { StaffLink as Link } from './StaffLink'
import { useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Select } from '@/shared/components/forms/Select'
import { ErrorState, Skeleton } from '@/shared/components/feedback/States'
import { DataTable } from '@/shared/components/tables/DataTable'
import { date, number } from '@/shared/format'
import { owner } from '../application/summary'
import type { Region } from '../domain/models'
import { staff } from '../infrastructure/region'
export function Meters({ data }: { data: Region }) {
  const [params, set] = useSearchParams()
  const meter = params.get('meter')
  const cycle = data.cycles.find((c) => c.id === params.get('cycle')) ?? data.cycles[0]
  const status = statuses.find((v) => v === params.get('status'))
  const [term, search] = useState('')
  const visible = data.meters.filter(
    (m) =>
      (!status || meterStatus(m) === status) &&
      (!term.trim() ||
        [m.number, m.area.name, owner(data, m.number)].some((v) => v.includes(term.trim()))),
  )
  function filter(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('status', value)
    else next.delete('status')
    next.delete('meter')
    set(next)
  }
  const selected = visible.find((m) => m.number === meter)
  const readings = useQuery({
    queryKey: ['meter-history', meter],
    queryFn: () => staff.readings(meter!),
    enabled: !!selected,
  })
  const bills = data.bills.filter((b) => b.cycleId === cycle?.id)
  const bill = bills.find((b) => b.meterNo === meter)
  const rows =
    readings.data?.filter(
      (r) => cycle && r.measuredAt >= cycle.startsAt && r.measuredAt <= cycle.endsAt,
    ) ?? []
  const complete =
    cycle && rows[0]?.measuredAt === cycle.endsAt && rows.at(-1)?.measuredAt === cycle.startsAt
  return (
    <>
      <Card className="stack">
        <div className="between">
          <h2>
            {status ? 'حالة العداد · ' + statusLabel[status] : 'كل العدادات'} ({visible.length})
          </h2>
          {(status || term) && (
            <button
              className="text-link"
              onClick={() => {
                search('')
                filter('')
              }}
            >
              عرض كل العدادات
            </button>
          )}
        </div>
        <div className="filters">
          <Select label="حالة العداد" value={status ?? ''} onChange={(e) => filter(e.target.value)}>
            <option value="">كل الحالات</option>
            {statuses.map((v) => (
              <option key={v} value={v}>
                {statusLabel[v]}
              </option>
            ))}
          </Select>
          <Input
            label="بحث بالعداد أو المشترك أو المنطقة"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <Select
            label="دورة القراءات"
            value={cycle?.id ?? ''}
            onChange={(e) =>
              set({
                ...(status ? { status } : {}),
                cycle: e.target.value,
                ...(selected ? { meter: selected.number } : {}),
              })
            }
          >
            {data.cycles.map((c) => (
              <option key={c.id}>{c.id}</option>
            ))}
          </Select>
        </div>
        {status === 'waiting' && (
          <p>تم ربط هذه العدادات ولم تصل منها أي قراءة بعد. لا يلزم اعتماد طلب الربط مرة أخرى.</p>
        )}
        {status === 'offline' && (
          <p>لهذه العدادات قراءات سابقة، وحالة الاتصال المسجّلة الآن منقطعة.</p>
        )}
        <DataTable
          key={(status ?? '') + term}
          columns={['العداد', 'منطقة الخدمة', 'المشترك', 'حالة العداد', 'الفوترة', 'القراءات']}
          rows={visible.map((m) => {
            const invoice = bills.find((b) => b.meterNo === m.number)
            return [
              m.number,
              m.area.name,
              m.subscriberId === null ? (
                'غير مرتبط'
              ) : (
                <Link className="text-link" to={'/accountant/subscribers?id=' + m.subscriberId}>
                  {owner(data, m.number)}
                </Link>
              ),
              <>
                {statusLabel[meterStatus(m)]}
                {m.faults?.some((r) => !r.restoredAt && r.repairStartedAt) && (
                  <small> · قيد المعالجة</small>
                )}
                {'users' in data && m.readings.length > 0 && (
                  <div>
                    <Link className="text-link" to={'/admin/maintenance?meter=' + m.number}>
                      الصيانة
                    </Link>
                  </div>
                )}
              </>,
              invoice ? (
                <Link className="text-link" to={'/accountant/invoices?id=' + invoice.id}>
                  فاتورة {invoice.id}
                </Link>
              ) : (
                'بلا فاتورة'
              ),
              <button
                className="text-link"
                onClick={() =>
                  set({ ...(status ? { status } : {}), meter: m.number, cycle: cycle?.id ?? '' })
                }
              >
                عرض السجل
              </button>,
            ]
          })}
        />
      </Card>
      {selected && (
        <Card className="stack">
          <div className="between">
            <h2>قراءات العداد {meter}</h2>
            {bill && (
              <Link className="text-link" to={'/accountant/invoices?id=' + bill.id}>
                فتح الفاتورة
              </Link>
            )}
          </div>
          <p>
            {owner(data, selected.number)} · {selected.tariff.name}
          </p>
          {readings.isError ? (
            <ErrorState retry={readings.refetch} />
          ) : readings.isPending ? (
            <Skeleton />
          ) : selected.subscriberId === null ? (
            <p>العداد متاح للربط.</p>
          ) : !readings.data.length ? (
            <p>بانتظار أول قراءة إلكترونية</p>
          ) : (
            <>
              {complete ? (
                <strong>
                  فرق القراءتين {number(Number(rows[0].kwh) - Number(rows.at(-1)!.kwh))} ك.و.س
                </strong>
              ) : (
                <strong className="warning">
                  قراءة بداية الدورة أو نهايتها غير متاحة. لا يمكن تأكيد الاستهلاك.
                </strong>
              )}
              <DataTable
                key={meter + ':' + cycle?.id}
                columns={['تاريخ القراءة', 'القراءة التراكمية', 'فرق اليوم السابق']}
                rows={rows.map((r, i) => {
                  const prev = rows[i + 1]
                  return [
                    date(r.measuredAt),
                    r.kwh,
                    prev && Date.parse(r.measuredAt) - Date.parse(prev.measuredAt) === 86400000
                      ? number(Number(r.kwh) - Number(prev.kwh))
                      : '—',
                  ]
                })}
              />
            </>
          )}
        </Card>
      )}
    </>
  )
}
