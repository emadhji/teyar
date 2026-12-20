import { useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { Select } from '@/shared/components/forms/Select'
import { EmptyState } from '@/shared/components/feedback/States'
import { Badge } from '@/shared/components/ui/Badge'
import { date } from '@/shared/format'
import { portal } from '../../infrastructure/portal'
import type { Ticket } from '../../domain/models'
import { useAction, useBills, useMeters, useResource } from '../usePortal'
import { Result, Feedback } from '../Shared'
const labels = {
  OPEN: 'تم الاستلام',
  IN_PROGRESS: 'قيد المعالجة',
  RESOLVED: 'تمت المعالجة',
  REJECTED: 'مرفوض',
}
export function TicketTimeline({ ticket: t }: { ticket: Ticket }) {
  const file = useAction(() => portal.attachment(t.id, t.attachment!.extension))
  const timeline = t.history.length
    ? t.history
    : [{ at: t.createdAt, state: t.state, decision: t.decision }]
  return (
    <article className="ticket stack">
      <div className="between">
        <b>
          طلب {t.id} · {t.invoiceId ? 'فاتورة ' + t.invoiceId : t.category + ' · ' + t.meterNo}
        </b>
        <Badge>{labels[t.state]}</Badge>
      </div>
      <p>{t.reason ?? t.description}</p>
      {t.attachment && (
        <>
          <Button variant="secondary" loading={file.isPending} onClick={() => file.mutate()}>
            تنزيل المرفق
          </Button>
          <Feedback action={file} />
        </>
      )}
      <ol>
        {timeline.map((event, i) => (
          <li key={i}>
            {labels[event.state]} · {date(event.at)}
            {event.decision && <p>{event.decision}</p>}
          </li>
        ))}
      </ol>
    </article>
  )
}
function TicketForm({ kind, children }: { kind: string; children: React.ReactNode }) {
  const fault = kind === 'faults'
  const form = useRef<HTMLFormElement>(null)
  const action = useAction(async () => {
    const data = new FormData(form.current!)
    const file = data.get('file')
    if (file instanceof File) {
      if (file.size === 0) data.delete('file')
      else if (file.size > 2097152) throw new Error('الحد الأقصى للمرفق ٢ ميغابايت.')
    }
    const result = await portal.submit(kind, data)
    form.current?.reset()
    return result
  })
  return (
    <form
      className="stack"
      ref={form}
      onSubmit={(e) => {
        e.preventDefault()
        action.mutate()
      }}
    >
      <h2>{fault ? 'تقديم بلاغ عطل' : 'اعتراض على فاتورة'}</h2>
      {children}
      {fault && (
        <Select label="نوع العطل" name="category">
          {['انقطاع الكهرباء', 'خلل العداد', 'تذبذب الجهد', 'أخرى'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
      )}
      <label className="field">
        {fault ? 'وصف العطل' : 'سبب الاعتراض'}
        <textarea
          required
          minLength={3}
          maxLength={1000}
          rows={5}
          name={fault ? 'description' : 'reason'}
        />
      </label>
      {!fault && (
        <label className="field">
          مرفق اختياري
          <input name="file" type="file" accept=".jpg,.jpeg,.png,.pdf" />
          <small>PDF أو JPEG أو PNG حتى ٢ ميغابايت</small>
        </label>
      )}
      <Button type="submit" loading={action.isPending}>
        {fault ? 'إرسال البلاغ' : 'إرسال الاعتراض'}
      </Button>
      <Feedback action={action} success={'تم تسجيل الطلب رقم ' + action.data?.id} />
    </form>
  )
}
function FaultForm({ initial }: { initial: string }) {
  const meters = useMeters()
  return (
    <Result query={meters}>
      {(rows) =>
        rows.length ? (
          <TicketForm kind="faults">
            <Select label="العداد" name="meterNo" defaultValue={initial}>
              {rows.map((m) => (
                <option key={m.number}>{m.number}</option>
              ))}
            </Select>
          </TicketForm>
        ) : (
          <EmptyState text="لا يوجد عداد مرتبط" />
        )
      }
    </Result>
  )
}
function ObjectionForm({ initial }: { initial: string }) {
  const bills = useBills()
  return (
    <Result query={bills}>
      {(rows) =>
        rows.length ? (
          <TicketForm kind="objections">
            <Select label="الفاتورة" name="invoiceId" defaultValue={initial}>
              {rows.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} · {b.cycleId} · عداد {b.meterNo}
                </option>
              ))}
            </Select>
          </TicketForm>
        ) : (
          <EmptyState text="لا توجد فاتورة صادرة" />
        )
      }
    </Result>
  )
}
export function Tickets({ kind }: { kind: 'objections' | 'faults' }) {
  const [params] = useSearchParams()
  const tickets = useResource(kind, () => portal.tickets(kind))
  return (
    <div className="two-col align-start">
      <Card>
        {kind === 'faults' ? (
          <FaultForm initial={params.get('meter') ?? ''} />
        ) : (
          <ObjectionForm initial={params.get('invoice') ?? ''} />
        )}
      </Card>
      <Card>
        <h2>متابعة الطلبات</h2>
        <Result query={tickets}>
          {(list) =>
            list.length ? (
              list.map((t) => <TicketTimeline key={t.id} ticket={t} />)
            ) : (
              <EmptyState text="لم ترسل طلبات بعد" />
            )
          }
        </Result>
      </Card>
    </div>
  )
}
