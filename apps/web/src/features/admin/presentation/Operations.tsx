import { MeterOverview } from './MeterOverview'
import { FinancialReport } from '@/shared/components/reports/FinancialReport'
import { Button } from '@/shared/components/ui/Button'
import { csvDownload } from '@/shared/infrastructure/csv'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Input } from '@/shared/components/forms/Input'
import { Select } from '@/shared/components/forms/Select'
import { DataTable } from '@/shared/components/tables/DataTable'
import { CycleFilter } from '@/features/accountant/presentation/Common'
import { MoneyStats } from '@/features/accountant/presentation/Reports'
import type { Data } from '../domain/models'
import { regions } from '../application/regions'
import { date, money } from '@/shared/format'
import { Form } from './Form'
const labels = {
  OPEN: 'جديد',
  IN_PROGRESS: 'قيد المعالجة',
  RESOLVED: 'تم الإصلاح',
  REJECTED: 'مرفوض',
}
export function Faults({ data: d }: { data: Data }) {
  const [id, set] = useState(0)
  const [params] = useSearchParams()
  const t = d.faults.find((f) => f.id === id)
  return (
    <>
      <Card>
        <DataTable
          columns={['البلاغ', 'العداد', 'التاريخ', 'النوع', 'الحالة', 'عرض']}
          rows={d.faults
            .filter((f) => !params.has('open') || ['OPEN', 'IN_PROGRESS'].includes(f.state))
            .map((f) => [
              f.id,
              f.meterNo,
              date(f.createdAt),
              f.category,
              labels[f.state],
              <button className="text-link" onClick={() => set(f.id)}>
                فتح البلاغ
              </button>,
            ])}
        />
      </Card>
      {t && (
        <Card className="stack" key={t.id + t.state}>
          <h2>
            بلاغ {id} · {d.meters.find((m) => m.number === t.meterNo)?.area.name}
          </h2>
          <p>{t.description}</p>
          {t.history.map((h, i) => (
            <p key={i}>
              {date(h.at)} · {labels[h.state]} · {h.decision}
            </p>
          ))}
          {d.meters.some((m) => m.number === t.meterNo && m.readings.length > 0) && (
            <Link
              className="text-link"
              to={'/admin/maintenance?meter=' + t.meterNo + '&fault=' + t.id}
            >
              صيانة اتصال العداد وسجل الإصلاح
            </Link>
          )}
          {!t.cause && ['OPEN', 'IN_PROGRESS'].includes(t.state) && (
            <Form path={'faults/' + id} title="تحديث البلاغ">
              <Select label="الحالة الجديدة" name="state">
                {t.state === 'OPEN' ? (
                  <option value="IN_PROGRESS">بدء المعالجة</option>
                ) : (
                  <>
                    <option value="RESOLVED">تم الإصلاح</option>
                    <option value="REJECTED">رفض البلاغ</option>
                  </>
                )}
              </Select>
              <Input required minLength={3} name="decision" label="الرد على المشترك" />
            </Form>
          )}
        </Card>
      )}
    </>
  )
}
export function Audit({ data: d }: { data: Data }) {
  const [query, set] = useState('')
  return (
    <Card className="stack">
      <h2>آخر 100 عملية</h2>
      <Input
        label="بحث بالمنفذ أو العملية أو السجل"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      <DataTable
        key={query}
        columns={['الوقت', 'المنفّذ', 'العملية', 'السجل']}
        rows={d.logs
          .map((l) => [
            new Date(l.createdAt).toLocaleString('ar-SY-u-nu-latn'),
            d.users.find((u) => u.id === l.actorId)?.name,
            l.action,
            l.target,
          ])
          .filter((r) => r.join(' ').toLowerCase().includes(query.toLowerCase()))}
      />
    </Card>
  )
}
export function Settings({ data: d }: { data: Data }) {
  return (
    <Card>
      <Form title="حفظ الإعدادات" path="settings">
        <Input
          label="نسبة الانحراف للمراجعة عن متوسط آخر ثلاث دورات"
          name="reviewPercent"
          type="number"
          min={1}
          max={500}
          required
          defaultValue={d.settings.reviewPercent}
        />
        <p>يسري الحد على المسودات الجديدة فقط.</p>
        <label className="field">
          إعلان لجميع المستخدمين · اتركه فارغاً لإخفائه
          <textarea name="notice" defaultValue={d.settings.notice} maxLength={300} />
        </label>
      </Form>
    </Card>
  )
}
export function Overview({ data: d, home }: { data: Data; home: boolean }) {
  const [cycle, set] = useState('')
  const [area, select] = useState('')
  const rows = regions(d, cycle).filter((r) => !area || r.name === area)
  const meters = new Set(d.meters.filter((m) => !area || m.area.name === area).map((m) => m.number))
  const columns = [
    'المنطقة',
    'العدادات',
    'قيمة الفواتير',
    'السداد',
    'الاسترداد',
    'الصافي',
    'المتبقي',
    'نسبة السداد',
  ]
  const rate = (paid: number, total: number) =>
    total ? Math.round((paid * 1000) / total) / 10 + '٪' : '—'
  return (
    <>
      {home ? (
        <>
          <div className="two-col">
            <Card className="balance">
              <span>شبكة الكهرباء · {d.areas.length} مناطق</span>
              <h2>{d.meters.length} عداداً</h2>
              <div className="between">
                <Link className="btn primary" to="/admin/meters">
                  إدارة العدادات
                </Link>
              </div>
            </Card>
            <Card className="balance light">
              <Link className="text-link" to="/admin/requests">
                مركز الطلبات ←
              </Link>
              <h2>
                {d.faults.filter((t) => t.state === 'OPEN' || t.state === 'IN_PROGRESS').length}{' '}
                بلاغ مفتوح
              </h2>
              <div className="between">
                <Link className="text-link" to="/admin/invoices">
                  {d.bills.filter((b) => ['REVIEW', 'DRAFT'].includes(b.status)).length} فاتورة
                  معلقة
                </Link>
                <Link className="btn secondary" to="/admin/faults">
                  البلاغات
                </Link>
              </div>
            </Card>
          </div>
          <MeterOverview meters={d.meters} />
        </>
      ) : (
        <Card className="stack">
          <div className="two-col">
            <CycleFilter cycles={d.cycles} value={cycle} set={set} />
            <Select label="المنطقة" value={area} onChange={(e) => select(e.target.value)}>
              <option value="">كل المناطق</option>
              {d.areas.map((a) => (
                <option key={a.id}>{a.name}</option>
              ))}
            </Select>
          </div>
          <small>نسبة السداد تقارن المبالغ المدفوعة قبل الاسترداد بقيمة الفواتير الصادرة.</small>
          <Button
            variant="secondary"
            onClick={() =>
              csvDownload('teyar-regions-' + (cycle || 'all'), [
                ['الدورة', ...columns],
                ...rows.map((r) => [
                  cycle || 'جميع الدورات',
                  r.name,
                  r.count,
                  r.issued,
                  r.paid,
                  r.refunded,
                  r.net,
                  r.outstanding,
                  rate(r.paid, r.issued),
                ]),
              ])
            }
          >
            تنزيل التقرير CSV
          </Button>
        </Card>
      )}
      <MoneyStats
        bills={d.bills.filter((b) => meters.has(b.meterNo) && (!cycle || b.cycleId === cycle))}
      />

      <FinancialReport
        printable={!home}
        title="مقارنة المناطق"
        scope={(area || 'كل المناطق') + ' · ' + (cycle || 'جميع الدورات')}
        rows={rows.map((r) => ({ ...r, label: r.name }))}
        columns={columns}
        values={rows.map((r) => [
          r.name,
          r.count,
          ...[r.issued, r.paid, r.refunded, r.net, r.outstanding].map(money),
          rate(r.paid, r.issued),
        ])}
      />
    </>
  )
}
