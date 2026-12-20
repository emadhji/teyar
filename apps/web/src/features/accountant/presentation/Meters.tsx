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
  const selected = data.meters.find((m) => m.number === meter)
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
        <Select
          label="دورة القراءات"
          value={cycle?.id ?? ''}
          onChange={(e) =>
            set({ cycle: e.target.value, ...(selected ? { meter: selected.number } : {}) })
          }
        >
          {data.cycles.map((c) => (
            <option key={c.id}>{c.id}</option>
          ))}
        </Select>
        <DataTable
          columns={['العداد', 'منطقة الخدمة', 'المشترك', 'الاتصال', 'الفوترة', 'القراءات']}
          rows={data.meters.map((m) => {
            const invoice = bills.find((b) => b.meterNo === m.number)
            return [
              m.number,
              m.area.name,
              <Link className="text-link" to={'/accountant/subscribers?id=' + m.subscriberId}>
                {owner(data, m.number)}
              </Link>,
              !m.readings.length ? 'بانتظار أول قراءة' : m.state === 'ONLINE' ? 'متصل' : 'منقطع',
              invoice ? (
                <Link className="text-link" to={'/accountant/invoices?id=' + invoice.id}>
                  فاتورة {invoice.id}
                </Link>
              ) : (
                'بلا فاتورة'
              ),
              <button
                className="text-link"
                onClick={() => set({ meter: m.number, cycle: cycle?.id ?? '' })}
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
