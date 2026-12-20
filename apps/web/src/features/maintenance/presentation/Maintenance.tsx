import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Data } from '@/features/admin/domain/models'
import { Card } from '@/shared/components/ui/Card'
import { Input } from '@/shared/components/forms/Input'
import { Button } from '@/shared/components/ui/Button'
import { Select } from '@/shared/components/forms/Select'
import { Alert } from '@/shared/components/feedback/States'
import { owner } from '@/features/accountant/application/summary'
import { meterStatus, statusLabel } from '@/shared/domain/meterStatus'
import { steps, step, elapsed } from '../application/repair'
import { updateRepair } from '../infrastructure/maintenance'
const time = (s: string) => new Date(s).toLocaleString('ar-SY-u-nu-latn')
export function Maintenance({ data }: { data: Data }) {
  const [params, set] = useSearchParams()
  const meters = data.meters
    .filter((m) => m.readings.length)
    .sort((a, b) => a.state.localeCompare(b.state))
  const meter =
    meters.find((m) => m.number === params.get('meter')) ??
    (!params.has('meter') ? meters[0] : undefined)
  return (
    <>
      <Card className="stack">
        <Select
          label="العداد · المشترك · حالة الاتصال"
          value={meter?.number ?? ''}
          onChange={(e) => set({ meter: e.target.value })}
        >
          <option disabled value="">
            اختر العداد
          </option>
          {meters.map((m) => (
            <option key={m.number} value={m.number}>
              {m.number} · {owner(data, m.number)} · {statusLabel[meterStatus(m)]}
            </option>
          ))}
        </Select>
        <p>
          العدادات التي تنتظر أول قراءة لا تدخل في صيانة الاتصال. آخر قراءة لا تحدد وقت الانقطاع.
        </p>
      </Card>
      {meter && (
        <RepairPanel key={meter.number} m={meter} data={data} fault={Number(params.get('fault'))} />
      )}
    </>
  )
}
function RepairPanel({ m, data, fault }: { m: Data['meters'][number]; data: Data; fault: number }) {
  const repairs = m.faults ?? [],
    active = repairs.find((r) => !r.restoredAt),
    action = step(m, active),
    client = useQueryClient()
  const reports = data.faults.filter(
    (f) =>
      f.meterNo === m.number &&
      !f.cause &&
      (f.state === 'OPEN' || (action === 'start' && f.state === 'IN_PROGRESS')),
  )
  const save = useMutation({
    mutationFn: (form: FormData) =>
      updateRepair(
        m.number,
        action,
        active?.id ?? Number(form.get('faultId')),
        String(form.get('note') ?? '').trim(),
      ),
    onSuccess: () =>
      Promise.all(
        ['region', 'notifications'].map((k) => client.invalidateQueries({ queryKey: [k] })),
      ),
  })
  return (
    <>
      <div className="two-col align-start">
        <Card className="stack">
          <div className="between">
            <h2>
              عداد {m.number} · {m.area.name}
            </h2>
            <strong className={m.state === 'ONLINE' ? 'positive' : 'negative'}>
              {statusLabel[meterStatus(m)]}
            </strong>
          </div>
          <Link className="text-link" to={'/admin/subscribers?id=' + m.subscriberId}>
            {owner(data, m.number)}
          </Link>
          <p>آخر قراءة مسجّلة · {time(m.readings[0].measuredAt)}</p>
          {m.state === 'OFFLINE' && (
            <>
              <strong>
                {active?.repairResult
                  ? 'بانتظار تأكيد الاتصال'
                  : active?.repairStartedAt
                    ? 'قيد المعالجة'
                    : 'بانتظار الفحص الفني'}
              </strong>
              <p>السبب · {active?.cause ?? 'غير معروف'}</p>
              <p>{active ? elapsed(active) : 'وقت الانقطاع ومدته غير معروفين'}</p>
              {active?.repairResult && <p>النتيجة · {active.repairResult}</p>}
            </>
          )}
        </Card>
        <Card>
          <form
            key={action}
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (!save.isPending) save.mutate(new FormData(e.currentTarget))
            }}
          >
            <h2>{steps[action]}</h2>
            {!active && (
              <Select
                label="البلاغ المرتبط"
                name="faultId"
                defaultValue={reports.find((f) => f.id === fault)?.id ?? 0}
              >
                <option value="0">إنشاء بلاغ صيانة</option>
                {reports.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id} · {f.description}
                  </option>
                ))}
              </Select>
            )}
            {action !== 'restore' && (
              <Input
                required
                minLength={3}
                maxLength={500}
                defaultValue={action === 'start' ? active?.cause : ''}
                name="note"
                label={
                  action === 'result'
                    ? 'نتيجة الفحص والإصلاح التي ستظهر للمشترك'
                    : 'سبب الانقطاع أو «غير معروف»'
                }
              />
            )}
            {(action === 'restore' || action === 'record') && (
              <label>
                <input type="checkbox" required />{' '}
                {action === 'restore'
                  ? 'تحققت من عودة اتصال العداد فعلياً'
                  : 'تحققت من انقطاع اتصال العداد'}
              </label>
            )}
            <small>
              هذا الإجراء يسجّل حالة الاتصال يدوياً ولا يتحكم بتغذية الكهرباء أو يضيف قراءات.
            </small>
            <Button type="submit" loading={save.isPending}>
              {steps[action]}
            </Button>
            {save.isError && <Alert>تعذّر تحديث البلاغ. راجع البيانات وأعد تحميل الصفحة.</Alert>}
            {save.isSuccess && (
              <strong role="status" className="positive">
                حُفظ التحديث في سجل العداد.
              </strong>
            )}
          </form>
        </Card>
      </div>
      <Card className="stack">
        <h2>سجل الصيانة</h2>
        {!repairs.length && <p>لا توجد أعمال صيانة مسجّلة.</p>}
        {repairs.map((r) => (
          <div key={r.id} className="stack">
            <b>
              بلاغ {r.id} · {r.cause}
            </b>
            {r.outageAt && <span>سُجّل الانقطاع في {time(r.outageAt)}</span>}
            <span>{elapsed(r)}</span>
            {r.repairStartedAt && <span>بدء المعالجة · {time(r.repairStartedAt)}</span>}
            {r.repairResult && <span>النتيجة · {r.repairResult}</span>}
            {r.restoredAt && (
              <span className="positive">استعادة الاتصال · {time(r.restoredAt)}</span>
            )}
          </div>
        ))}
      </Card>
    </>
  )
}
