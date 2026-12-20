import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Select } from '@/shared/components/forms/Select'
import { DataTable } from '@/shared/components/tables/DataTable'
import { downloadAttachment } from '@/shared/infrastructure/attachment'
import { date, money } from '@/shared/format'
import { staff } from '../infrastructure/region'
import type { Decision, Invoice, Objection, Region } from '../domain/models'
import { Outcome, useOperation } from './Common'
import { BillSummary } from './Invoices'
const stages = {
  OPEN: 'جديد',
  IN_PROGRESS: 'قيد المعالجة',
  RESOLVED: 'تمت المعالجة',
  REJECTED: 'مرفوض',
}
function DecisionForm({ ticket: t, bill }: { ticket: Objection; bill: Invoice }) {
  const [action, set] = useState<Decision | ''>(''),
    [reason, setReason] = useState(''),
    [password, setPassword] = useState('')
  const start = useOperation(() => staff.start(t.id))
  const decide = useOperation(async () => {
    if (!action) throw new Error()
    await staff.decide(t.id, action, reason, password)
    setPassword('')
  })
  const refundable = bill.payment && !bill.payment.refund
  return (
    <>
      {t.state === 'OPEN' && (
        <Button loading={start.isPending} onClick={() => start.mutate()}>
          بدء المعالجة
        </Button>
      )}
      {start.isError && <Outcome operation={start} success="" />}
      {t.state === 'IN_PROGRESS' && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!decide.isPending) decide.mutate()
          }}
        >
          <Select
            required
            label="القرار"
            value={action}
            onChange={(e) => set(e.target.value as Decision)}
          >
            <option value="">اختر القرار</option>
            <option value="RESOLVE">إغلاق مع توضيح دون استرداد</option>
            <option value="REJECT">رفض الاعتراض</option>
            {refundable && <option value="REFUND">استرداد كامل إلى المحفظة</option>}
          </Select>
          {action === 'REFUND' && (
            <p className="warning">
              سيُعاد {money(bill.total)} إلى المحفظة التي سددت الفاتورة. لا يمكن التراجع عن
              الاسترداد.
            </p>
          )}
          <label className="field">
            الرد الظاهر للمشترك
            <textarea
              required
              minLength={5}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <PasswordInput
            required
            autoComplete="current-password"
            label="كلمة مرور المحاسب"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            type="submit"
            disabled={!action || reason.trim().length < 5 || (action === 'REFUND' && !refundable)}
            loading={decide.isPending}
          >
            {action === 'REFUND' ? 'تأكيد استرداد ' + money(bill.total) : 'تأكيد القرار'}
          </Button>
        </form>
      )}
      <Outcome operation={decide} success="حُفظ القرار بنجاح" />
    </>
  )
}
function RequestCard({ ticket: t, bill }: { ticket: Objection; bill: Invoice }) {
  const file = useMutation({ mutationFn: () => downloadAttachment(t.id, t.attachment!.extension) })
  return (
    <Card className="stack">
      <div className="between">
        <h2>اعتراض رقم {t.id}</h2>
        <strong>{stages[t.state]}</strong>
      </div>
      <p>{t.reason}</p>
      {t.attachment && (
        <>
          <Button variant="secondary" loading={file.isPending} onClick={() => file.mutate()}>
            تنزيل المرفق
          </Button>
          <Outcome operation={file} success="تم تنزيل المرفق" />
        </>
      )}
      <ol className="ticket">
        {t.history.map((h, i) => (
          <li key={i}>
            {date(h.at)} · {stages[h.state]} {h.decision && <p>{h.decision}</p>}
          </li>
        ))}
      </ol>
      <DecisionForm ticket={t} bill={bill} />
    </Card>
  )
}
export function Objections({ data }: { data: Region }) {
  const [params] = useSearchParams(),
    [filter, set] = useState('')
  const ticket = data.tickets.find((t) => t.id === Number(params.get('id')))
  const bill = data.bills.find((b) => b.id === ticket?.invoiceId)
  if (ticket && bill)
    return (
      <>
        <Link className="text-link" to="/accountant/objections">
          كل الاعتراضات
        </Link>
        <div className="two-col align-start">
          <RequestCard ticket={ticket} key={ticket.id} bill={bill} />
          <BillSummary bill={bill} data={data} />
        </div>
      </>
    )
  return (
    <Card className="stack">
      <Select label="حالة الاعتراض" value={filter} onChange={(e) => set(e.target.value)}>
        <option value="">جميع الحالات</option>
        {Object.entries(stages).map(([v, s]) => (
          <option key={v} value={v}>
            {s}
          </option>
        ))}
      </Select>
      <DataTable
        key={filter}
        columns={['الطلب', 'تاريخ التقديم', 'الفاتورة', 'الحالة', 'التفاصيل']}
        rows={data.tickets
          .filter((t) => !filter || t.state === filter)
          .map((t) => [
            t.id,
            date(t.createdAt),
            t.invoiceId,
            stages[t.state],
            <Link className="text-link" to={'/accountant/objections?id=' + t.id}>
              فتح الاعتراض
            </Link>,
          ])}
      />
    </Card>
  )
}
