import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { Input } from '@/shared/components/forms/Input'
import { Select } from '@/shared/components/forms/Select'
import { Button } from '@/shared/components/ui/Button'
import { Alert, Skeleton, ErrorState } from '@/shared/components/feedback/States'
import { date } from '@/shared/format'
import type { Data } from '@/features/admin/domain/models'
import { onboarding } from '../infrastructure/service'
import { labels, useRequests } from './Links'
import { normalizeNumber } from '../domain/models'
export function ReviewLinks({ data }: { data: Data }) {
  const requests = useRequests(),
    client = useQueryClient()
  const [state, filter] = useState('PENDING'),
    [term, search] = useState(''),
    [id, set] = useState(0)
  const decision = useMutation({
    mutationFn: (body: Parameters<typeof onboarding.decide>[1]) => onboarding.decide(id, body),
    onSuccess: async () => {
      set(0)
      await Promise.all(
        ['meter-links', 'region', 'notifications', 'customer'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      )
    },
  })
  if (requests.isPending) return <Skeleton />
  if (requests.isError) return <ErrorState retry={requests.refetch} />
  const rows = requests.data.filter(
    (r) =>
      (!state || state === r.state) &&
      [r.meterNo, r.subscriber?.user.name, r.subscriber?.accountNo].some((s) =>
        s?.includes(normalizeNumber(term.trim())),
      ),
  )
  const r = rows.find((row) => row.id === id)
  const existing = data.meters.find((m) => m.number === r?.meterNo)
  return (
    <>
      <Card className="stack">
        <div className="two-col">
          <Input
            label="بحث بالعداد أو الاسم أو الحساب"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          <Select label="حالة الطلب" value={state} onChange={(e) => filter(e.target.value)}>
            <option value="">كل الطلبات</option>
            {Object.entries(labels).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        {decision.isSuccess && <strong role="status">حُفظ القرار وأُرسل إشعار للمشترك.</strong>}
        <DataTable
          key={term + state}
          columns={['العداد', 'المشترك', 'منطقة الحساب', 'تاريخ الطلب', 'الحالة', 'القرار']}
          rows={rows.map((row) => [
            row.meterNo,
            row.subscriber?.user.name,
            row.subscriber?.user.area?.name || 'غير محددة',
            date(row.createdAt),
            labels[row.state],
            row.state === 'PENDING' ? (
              <button
                className="text-link"
                disabled={decision.isPending}
                onClick={() => {
                  decision.reset()
                  set(row.id)
                }}
              >
                مراجعة
              </button>
            ) : (
              row.reason || date(row.decidedAt!)
            ),
          ])}
        />
      </Card>
      {r?.state === 'PENDING' && (
        <Card className="stack customer" key={id}>
          <h2>
            عداد {r.meterNo} · {r.subscriber?.user.name}
          </h2>
          <p>
            {r.subscriber?.accountNo} · {r.subscriber?.user.phone} · {r.subscriber?.user.email}
          </p>
          <p>
            تحقق يدوياً من ملكية العداد عبر مستند الاشتراك. لا يوجد اتصال بشركة الكهرباء حالياً.
            اختيار منطقة الخدمة لا يغيّر منطقة الحساب المحددة.
          </p>
          <div className="two-col">
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                decision.mutate({
                  areaId: Number(f.get('areaId')),
                  tariffId: Number(f.get('tariffId')),
                })
              }}
            >
              <Select
                label="منطقة خدمة العداد"
                name="areaId"
                required
                defaultValue={
                  data.areas.find((a) => a.name === existing?.area.name)?.id ??
                  r.subscriber?.user.areaId ??
                  ''
                }
              >
                <option value="">اختر المنطقة</option>
                {data.areas
                  .filter((a) => !existing || a.name === existing.area.name)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
              <Select
                label="التعرفة"
                name="tariffId"
                required
                defaultValue={existing?.tariff.id ?? ''}
              >
                <option value="">اختر التعرفة</option>
                {data.tariffs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <label>
                <input type="checkbox" required /> تحققت من ملكية العداد
              </label>
              <Button type="submit" disabled={decision.isPending}>
                الموافقة وربط العداد
              </Button>
            </form>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                decision.mutate({
                  reason: String(new FormData(e.currentTarget).get('reason')).trim(),
                })
              }}
            >
              <Input
                name="reason"
                label="سبب الرفض للمشترك"
                required
                minLength={3}
                maxLength={500}
              />
              <Button type="submit" disabled={decision.isPending}>
                رفض الطلب
              </Button>
            </form>
          </div>
          {decision.isError && (
            <Alert>تعذّر حفظ القرار. تحقّق من حالة الحساب والطلب والبيانات.</Alert>
          )}
        </Card>
      )}
    </>
  )
}
