import { Remind } from './Remind'
import { useState } from 'react'
import { StaffLink as Link } from './StaffLink'
import { useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Input } from '@/shared/components/forms/Input'
import { Select } from '@/shared/components/forms/Select'
import { DataTable } from '@/shared/components/tables/DataTable'
import { money, date, number } from '@/shared/format'
import { staff } from '../infrastructure/region'
import { comparison, owner } from '../application/summary'
import type { Invoice, Region } from '../domain/models'
import { labels, state, Status, CycleFilter, Outcome, useOperation } from './Common'
export function InvoiceList({ rows }: { rows: Invoice[] }) {
  return (
    <DataTable
      columns={['الدورة', 'العداد', 'ك.و.س', 'القيمة', 'الحالة', 'التفاصيل']}
      rows={rows.map((b) => [
        b.cycleId,
        b.meterNo,
        b.kwh,
        money(b.total),
        <Status bill={b} />,
        <Link className="text-link" to={'/accountant/invoices?id=' + b.id}>
          فاتورة {b.id}
        </Link>,
      ])}
    />
  )
}
export function BillSummary({ bill: b, data }: { bill: Invoice; data: Region }) {
  const history = comparison(b, data.bills)
  return (
    <Card className="stack">
      <div className="between">
        <h2>
          فاتورة رقم {b.id} · {b.cycleId}
        </h2>
        <Status bill={b} />
      </div>
      <div className="between">
        {b.assignment
          ? b.assignment.subscriber.user.name + ' · ' + b.assignment.subscriber.accountNo
          : owner(data, b.meterNo)}
        <Link
          className="text-link"
          to={'/accountant/meters?meter=' + b.meterNo + '&cycle=' + b.cycleId}
        >
          العداد {b.meterNo}
        </Link>
      </div>
      <div className="filters facts">
        {[b.opening, b.closing].map((r) => (
          <div key={r.measuredAt}>
            <small>{date(r.measuredAt)}</small>
            <strong>{r.kwh}</strong>
          </div>
        ))}
        <div>
          <small>استهلاك الدورة</small>
          <strong>{b.kwh} ك.و.س</strong>
        </div>
      </div>
      {history && (
        <p>
          متوسط آخر ثلاث دورات {number(history.average)} ك.و.س{' '}
          {history.change !== null &&
            ' · ' + (history.change < 0 ? 'انخفاض ' : 'زيادة ') + Math.abs(history.change) + '٪'}
        </p>
      )}
      {b.items.map((item, i) => (
        <div className="between detail" key={item.id}>
          <span>
            شريحة {i + 1} · {item.kwh} × {number(item.price)}
          </span>
          <strong>{money(item.amount)}</strong>
        </div>
      ))}
      <div className="between">
        <b>الإجمالي</b>
        <h2>{money(b.total)}</h2>
      </div>
      {b.issuedAt && (
        <small>
          الإصدار {date(b.issuedAt)} · الاستحقاق {date(b.cycle.dueAt)}
        </small>
      )}
      {b.payment && <small>إيصال السداد · {b.payment.receipt}</small>}
      {b.payment?.refund && <p>أُعيد المبلغ كاملاً بتاريخ {date(b.payment.refund.createdAt)}</p>}
      {b.reviewNote && <p>ملاحظة المراجعة · {b.reviewNote}</p>}
    </Card>
  )
}
function InvoiceActions({ bill: b }: { bill: Invoice }) {
  const [note, setNote] = useState(''),
    [open, setOpen] = useState(false)
  const review = useOperation(() => staff.review(b.id, note))
  const issue = useOperation(async () => {
    await staff.approve(b.id)
    setOpen(false)
  })
  return (
    <>
      {b.status === 'REVIEW' && (
        <Card className="stack">
          <h2>مراجعة الاستهلاك غير المعتاد</h2>
          <p>
            تجاوز الانحراف حد المراجعة عند إنشاء الفاتورة. راجع القراءات قبل تحويل الفاتورة إلى
            مسودة. اتركها قيد المراجعة إن بقي الشك.
          </p>
          <label className="field">
            نتيجة التحقق الداخلية
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          </label>
          <Button
            disabled={note.trim().length < 5}
            loading={review.isPending}
            onClick={() => review.mutate()}
          >
            تأكيد القراءة وتحويلها إلى مسودة
          </Button>
        </Card>
      )}
      <Outcome operation={review} success="حُفظت المراجعة. المسودة بانتظار الاعتماد." />
      {b.status === 'DRAFT' && (
        <Card className="stack">
          <p>بعد الاعتماد تظهر الفاتورة للمشترك وتصبح متاحة للسداد.</p>
          <Button onClick={() => setOpen(true)}>اعتماد الفاتورة</Button>
        </Card>
      )}
      {open && (
        <Dialog
          open
          title="تأكيد إصدار الفاتورة"
          onOpenChange={(v) => {
            if (!issue.isPending) setOpen(v)
          }}
        >
          <div className="stack">
            <p>
              العداد {b.meterNo} · الدورة {b.cycleId} · {money(b.total)}
            </p>
            <Outcome operation={issue} success="" />
            <Button loading={issue.isPending} onClick={() => issue.mutate()}>
              تأكيد الإصدار
            </Button>
          </div>
        </Dialog>
      )}
      {issue.isSuccess && (
        <strong role="status" className="positive">
          صدرت الفاتورة بنجاح
        </strong>
      )}
    </>
  )
}
export function Invoices({ data }: { data: Region }) {
  const [params] = useSearchParams()
  const [cycle, setCycle] = useState(''),
    [filter, setFilter] = useState(params.get('status') ?? ''),
    [search, setSearch] = useState('')
  const bill = data.bills.find((b) => b.id === Number(params.get('id')))
  if (bill)
    return (
      <>
        <Link className="text-link" to="/accountant/invoices">
          كل الفواتير
        </Link>
        <BillSummary data={data} bill={bill} />
        {bill.status === 'ISSUED' && <Remind bill={bill} />}
        <InvoiceActions key={bill.id} bill={bill} />
      </>
    )
  if (params.has('id')) return <Card>الفاتورة غير متاحة لهذا الحساب.</Card>
  const today = Date.parse(new Date().toISOString().slice(0, 10))
  const rows = data.bills.filter(
    (b) =>
      (!cycle || cycle === b.cycleId) &&
      (!filter ||
        state(b) === filter ||
        (b.status === 'ISSUED' &&
          (filter === 'late'
            ? Date.parse(b.cycle.dueAt) < today
            : filter === 'soon' &&
              Date.parse(b.cycle.dueAt) >= today &&
              Date.parse(b.cycle.dueAt) < today + 8 * 86400000))) &&
      [
        b.meterNo,
        String(b.id),
        b.assignment
          ? b.assignment.subscriber.user.name + ' · ' + b.assignment.subscriber.accountNo
          : owner(data, b.meterNo),
      ].some((s) => s.includes(search.trim())),
  )
  return (
    <Card className="stack">
      <div className="filters">
        <Input
          label="بحث"
          placeholder="المشترك أو العداد أو الفاتورة"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <CycleFilter cycles={data.cycles} value={cycle} set={setCycle} />
        <Select label="حالة الفاتورة" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">كل الحالات</option>
          <option value="late">متأخرة</option>
          <option value="soon">تستحق اليوم أو خلال 7 أيام</option>
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </div>
      <InvoiceList key={search + cycle + filter} rows={rows} />
    </Card>
  )
}
