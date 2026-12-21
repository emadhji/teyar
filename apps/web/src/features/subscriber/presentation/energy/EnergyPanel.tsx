import { advice } from '../../application/advice'
import { Unlink } from '@/features/onboarding/presentation/Unlink'
import { Welcome } from '@/features/onboarding/presentation/Links'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Badge } from '@/shared/components/ui/Badge'
import { Select } from '@/shared/components/forms/Select'
import { Button } from '@/shared/components/ui/Button'
import { Input } from '@/shared/components/forms/Input'

import { DataTable } from '@/shared/components/tables/DataTable'
import { date, money, number } from '@/shared/format'
import { Detail, Feedback, Result } from '../Shared'
import { useEnergy, useMeters, useAction } from '../usePortal'
import type { Meter } from '../../domain/models'
import type { Energy } from '../../application/energy'
import { portal } from '../../infrastructure/portal'
const ConsumptionChart = lazy(() =>
  import('@/shared/components/charts/ConsumptionChart').then((m) => ({
    default: m.ConsumptionChart,
  })),
)
function Budget({ meter }: { meter: Meter }) {
  const [amount, set] = useState(String(meter.budget ?? 0))
  const action = useAction(() => portal.budget(meter.number, Number(amount)))
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        action.mutate()
      }}
    >
      <Input
        required
        label="ميزانية الدورة بالليرة السورية"
        type="number"
        step={1}
        min={0}
        max={1000000000}
        value={amount}
        onChange={(e) => {
          set(e.target.value)
          action.reset()
        }}
      />
      <small>يظهر تنبيه عند بلوغ 80٪ من الميزانية. أدخل صفراً لإلغاء التنبيه.</small>
      <Button type="submit" loading={action.isPending}>
        حفظ الميزانية
      </Button>
      <Feedback action={action} success="تم حفظ الميزانية" />
    </form>
  )
}
function MeterDetails({ meter }: { meter: Meter }) {
  return (
    <div className="two-col">
      <Card className="stack">
        <div className="between">
          <h2>العداد {meter.number}</h2>
          <Badge
            tone={
              !meter.readings.length
                ? 'warning'
                : meter.state === 'ONLINE'
                  ? 'positive'
                  : 'negative'
            }
          >
            {!meter.readings.length
              ? 'بانتظار أول قراءة'
              : meter.state === 'ONLINE'
                ? 'متصل'
                : 'غير متصل'}
          </Badge>
        </div>
        {meter.readings.length > 0 && meter.state === 'OFFLINE' && (
          <p>
            سبب انقطاع الاتصال ·{' '}
            {meter.faults?.find((r) => !r.restoredAt)?.cause ?? 'غير معروف، بانتظار الفحص الفني'} ·{' '}
            <Link className="text-link" to="/subscriber/faults">
              متابعة البلاغات
            </Link>
          </p>
        )}
        <Detail title="المنطقة" value={meter.area.name} />
        <Detail title="الاشتراك" value={meter.tariff.name} />
        <Detail
          title="آخر قراءة تراكمية"
          value={meter.readings[0] ? number(Number(meter.readings[0].kwh)) + ' ك.و.س' : '—'}
        />
        {meter.tariff.tiers.map((t) => (
          <Detail
            key={t.fromKwh}
            title={'بدءاً من ' + number(t.fromKwh) + ' ك.و.س'}
            value={money(t.price) + ' لكل ك.و.س'}
          />
        ))}
        <Link className="text-link" to={'/subscriber/faults?meter=' + meter.number}>
          الإبلاغ عن عطل
        </Link>
      </Card>
      <Card className="stack">
        <h2>ضبط الإنفاق</h2>
        <Budget meter={meter} />
      </Card>
    </div>
  )
}
export function UsageSummary({ data, meter }: { data: Energy; meter: Meter }) {
  const tip = advice(data)
  const { estimate, last, current, monthTotal, change } = data
  const ratio =
    meter.budget && estimate?.total != null
      ? Math.round((estimate.total * 100) / meter.budget)
      : null
  return (
    <Card className="stack">
      <div className="between">
        <h2>استهلاك العداد {meter.number}</h2>
        <Badge tone={estimate?.state === 'COMPLETE' ? 'positive' : 'warning'}>
          {estimate?.state === 'COMPLETE' ? 'قراءات مكتملة' : 'قراءات ناقصة'}
        </Badge>
      </div>
      <div className="filters facts">
        <div>
          <small>آخر يوم مسجّل {last && date(last.date)}</small>
          <strong>{last ? number(last.kwh) + ' ك.و.س' : '—'}</strong>
        </div>
        <div>
          <small>مجموع الأيام المسجّلة {data.month}</small>
          <strong>{last ? number(monthTotal) + ' ك.و.س' : '—'}</strong>
        </div>
        <div>
          <small>تقدير دورة {current?.id} حتى آخر قراءة</small>
          <strong>{estimate?.total != null ? money(estimate.total) : 'غير متاح'}</strong>
        </div>
      </div>
      {estimate?.asOf && (
        <div className="between">
          <p>
            آخر تحديث {date(estimate.asOf)} · الاستهلاك {estimate.kwh} ك.و.س
          </p>
          {change !== null && (
            <Badge tone={change > 50 ? 'warning' : 'neutral'}>
              {change === 0
                ? 'مماثل للدورة السابقة'
                : (change > 0 ? 'ارتفاع ' : 'انخفاض ') + Math.abs(change) + '٪ عن الدورة السابقة'}
            </Badge>
          )}
        </div>
      )}
      {ratio !== null && (
        <div className="budget">
          <div className="between">
            <span>
              {ratio >= 100
                ? 'بلغت حد الميزانية'
                : ratio >= 80
                  ? 'اقتربت من حد الميزانية'
                  : 'نسبة استهلاك الميزانية'}
            </span>
            <b>
              {ratio}٪ من {money(meter.budget!)}
            </b>
          </div>
          <progress aria-label="استهلاك الميزانية" value={Math.min(ratio, 100)} max={100} />
        </div>
      )}
      {tip && (
        <div className="budget">
          <h3>نصيحة من تيّار</h3>
          <p>{tip.text}</p>
          <small>
            المتوسط اليومي {number(tip.average)} ك.و.س · أعلى يوم {date(tip.peak.date)} باستهلاك{' '}
            {number(tip.peak.kwh)} ك.و.س
          </small>
        </div>
      )}
    </Card>
  )
}
function History({ data, compact, meterNo }: { data: Energy; compact: boolean; meterNo: string }) {
  const [period, set] = useState(compact ? '30' : '7')
  const rows = data.days.slice(-Number(period))
  return (
    <Card className="stack">
      <div className="between">
        <h2>الاستهلاك اليومي · ك.و.س</h2>
        <Select label="الفترة" value={period} onChange={(e) => set(e.target.value)}>
          {[7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              آخر {n} يوماً مسجّلاً
            </option>
          ))}
        </Select>
      </div>
      <Suspense fallback={<p role="status">جارٍ تحميل المخطط…</p>}>
        {' '}
        <ConsumptionChart data={rows.map((d) => ({ cycle: d.date, kwh: d.kwh }))} />
      </Suspense>
      {compact ? (
        <Link className="text-link" to={'/subscriber/consumption?meter=' + meterNo}>
          سجل القراءات اليومي
        </Link>
      ) : (
        <DataTable
          key={period}
          columns={['اليوم', 'قراءة نهاية اليوم', 'الاستهلاك (ك.و.س)']}
          rows={[...rows].reverse().map((d) => [date(d.date), d.reading, number(d.kwh)])}
        />
      )}
    </Card>
  )
}
export function EnergyPanel({ page, initial }: { page: string; initial: string }) {
  const meters = useMeters()
  const [selected, set] = useState(initial)
  return (
    <Result query={meters}>
      {(rows) => {
        const meter = rows.find((m) => m.number === selected) ?? rows[0]
        if (!meter) return <Welcome />
        return (
          <>
            {rows.length > 1 && (
              <Select
                label="اختر العداد"
                value={meter.number}
                onChange={(e) => set(e.target.value)}
              >
                {rows.map((m) => (
                  <option key={m.number}>{m.number}</option>
                ))}
              </Select>
            )}
            {page === 'meters' && <MeterDetails key={meter.number} meter={meter} />}
            {page === 'meters' && <Unlink key={'unlink' + meter.number} meter={meter} />}
            {page === '' && (
              <Card className="between">
                <strong className="positive">عداد {meter.number} · مرتبط بحسابك</strong>
                <span>
                  {meter.area.name} ·{' '}
                  {!meter.readings.length
                    ? 'بانتظار أول قراءة'
                    : meter.state === 'ONLINE'
                      ? 'متصل'
                      : 'منقطع'}
                </span>
                <Link className="text-link" to={'/subscriber/meters?meter=' + meter.number}>
                  إدارة العداد
                </Link>
              </Card>
            )}
            {meter.readings.length ? (
              <MeterUsage meter={meter} page={page} />
            ) : (
              <Card>
                تم ربط العداد {meter.number} · بانتظار أول قراءة إلكترونية. سيظهر الاستهلاك بعد وصول
                القراءات.
              </Card>
            )}
          </>
        )
      }}
    </Result>
  )
}
function MeterUsage({ meter, page }: { meter: Meter; page: string }) {
  const query = useEnergy(meter.number)
  return (
    <Result query={query}>
      {(data) => (
        <>
          <UsageSummary meter={meter} data={data} />
          <History meterNo={meter.number} data={data} compact={page !== 'consumption'} />
        </>
      )}
    </Result>
  )
}
