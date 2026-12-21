import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { http } from '@/shared/infrastructure/api'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Alert, ErrorState, Skeleton } from '@/shared/components/feedback/States'
import { date, money, number } from '@/shared/format'
import type { Meter, Reading } from '@/shared/domain/billing'
import { useBills } from '@/features/subscriber/presentation/usePortal'
type Release = {
  id: number
  assignmentId: number
  reason: string
  createdAt: string
  decision: string
  state: 'PENDING' | 'REJECTED' | 'APPROVED'
  assignment: {
    meterNo: string
    subscriberId: number
    subscriber: { accountNo: string; user: { name: string } }
    readings: Reading[]
    invoices: { total: number; status: string }[]
    meter: { area: { name: string } }
  }
}
export function useUnlinks() {
  return useQuery({
    queryKey: ['unlinks'],
    queryFn: async () => (await http.get<Release[]>('/unlinks')).data,
    refetchOnMount: 'always',
    refetchInterval: 30000,
  })
}
function useSave() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) => http.post(path, body),
    onSuccess: () =>
      Promise.all(
        ['unlinks', 'customer', 'region', 'subscriber', 'notifications'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  })
}
function issue(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) return 'تحقق من كلمة المرور.'
    switch (error.response?.data?.message) {
      case 'BILLING_PENDING':
        return 'توجد فاتورة غير مسددة أو قيد الإعداد. راجع الفواتير أو تواصل مع المحاسب.'
      case 'MAINTENANCE_PENDING':
        return 'انتظر إغلاق طلب الصيانة قبل فك الارتباط.'
      case 'OBJECTION_PENDING':
        return 'انتظر البت في الاعتراض المفتوح قبل فك الارتباط.'
    }
  }
  return 'تعذّر تنفيذ الطلب. حدّث الصفحة وراجع حالة الطلب.'
}
function last(reading?: Reading) {
  return reading
    ? number(Number(reading.kwh)) + ' ك.و.س · ' + date(reading.measuredAt)
    : 'لا توجد قراءة'
}
export function Unlink({ meter: m }: { meter: Meter }) {
  const [open, set] = useState(false),
    requests = useUnlinks(),
    save = useSave(),
    bills = useBills()
  const a = m.assignments?.[0]
  if (!a) return null
  const request = requests.data?.find((r) => r.assignmentId === a.id)
  const due = bills.data
    ?.filter((b) => b.meterNo === m.number && !b.payment)
    .reduce((n, b) => n + b.total, 0)
  return (
    <Card className="stack">
      <div className="between">
        <strong className="positive">
          العداد مرتبط بحسابك بنجاح {a.startedAt && ' · ' + date(a.startedAt)}
        </strong>
        <Link className="text-link" to="/subscriber/links">
          إضافة عداد آخر
        </Link>
        {request?.state === 'PENDING' ? (
          <b>طلب فك الارتباط قيد المراجعة</b>
        ) : (
          <button
            className="negative"
            onClick={() => {
              save.reset()
              set(true)
            }}
          >
            فك الارتباط
          </button>
        )}
      </div>
      {request?.state === 'REJECTED' && <p>سبب رفض فك الارتباط · {request.decision}</p>}
      <Dialog
        title={'فك ارتباط العداد ' + m.number}
        open={open && request?.state !== 'PENDING'}
        onOpenChange={(v) => {
          if (!save.isPending) set(v)
        }}
      >
        <p>
          بعد موافقة المدير ستبقى فواتيرك ومدفوعاتك محفوظة ولن تتمكن من متابعة القراءات الجديدة. لن
          تتأثر التغذية الكهربائية.
        </p>
        <p>آخر قراءة · {last(m.readings[0])}</p>
        <b>المستحقات · {due === undefined ? 'جارٍ التحقق' : money(due)}</b>
        {due === 0 ? (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              save.mutate(
                {
                  path: '/assignments/' + a.id + '/unlink',
                  body: { reason: f.get('reason'), password: f.get('password') },
                },
                { onSuccess: () => set(false) },
              )
            }}
          >
            <Input required label="سبب فك الارتباط" name="reason" minLength={3} maxLength={500} />
            <PasswordInput
              required
              name="password"
              autoComplete="current-password"
              label="كلمة المرور للتأكيد"
            />
            <Button type="submit" loading={save.isPending}>
              إرسال الطلب للمدير
            </Button>
            {save.isError && <Alert>{issue(save.error)}</Alert>}
          </form>
        ) : (
          <Link className="text-link" to="/subscriber/invoices">
            مراجعة الفواتير قبل فك الارتباط
          </Link>
        )}
      </Dialog>
    </Card>
  )
}
export function ReleaseDesk() {
  const query = useUnlinks(),
    save = useSave()
  const [all, set] = useState(false)
  if (query.isPending) return <Skeleton />
  if (query.isError) return <ErrorState retry={query.refetch} />
  const rows = query.data.filter((r) => all || r.state === 'PENDING')
  return (
    <>
      <Card className="between">
        <h2>طلبات فك الارتباط</h2>
        <button className="text-link" onClick={() => set(!all)}>
          {all ? 'قيد المراجعة فقط' : 'عرض السجل'}
        </button>
      </Card>
      {save.isSuccess && <strong role="status">حُفظ القرار وأُبلغ المشترك.</strong>}
      {save.isError && <Alert>{issue(save.error)}</Alert>}
      {!rows.length && <Card>لا توجد طلبات بانتظار المراجعة.</Card>}
      {rows.map((r) => {
        const a = r.assignment
        return (
          <Card key={r.id} className="stack customer">
            <div className="between">
              <h2>
                عداد {a.meterNo} · {a.meter.area.name}
              </h2>
              <Link className="text-link" to={'/admin/subscribers?id=' + a.subscriberId}>
                {a.subscriber.user.name} · {a.subscriber.accountNo}
              </Link>
            </div>
            <p>
              {date(r.createdAt)} · {r.reason}
            </p>
            <p>آخر قراءة · {last(a.readings[0])}</p>
            <p>
              المستحقات ·{' '}
              {money(
                a.invoices.filter((i) => i.status === 'ISSUED').reduce((n, i) => n + i.total, 0),
              )}
            </p>
            {r.state === 'PENDING' ? (
              <div className="two-col">
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    save.mutate({
                      path: '/unlinks/' + r.id,
                      body: { state: 'APPROVED', decision: '' },
                    })
                  }}
                >
                  <label>
                    <input required type="checkbox" /> راجعت التسوية وأوافق على إتاحة العداد للربط
                    مجدداً
                  </label>
                  <Button type="submit" disabled={save.isPending}>
                    تأكيد فك الارتباط
                  </Button>
                </form>
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    save.mutate({
                      path: '/unlinks/' + r.id,
                      body: {
                        state: 'REJECTED',
                        decision: new FormData(e.currentTarget).get('decision'),
                      },
                    })
                  }}
                >
                  <Input label="سبب الرفض" required name="decision" minLength={3} maxLength={500} />
                  <Button type="submit" disabled={save.isPending} variant="secondary">
                    رفض الطلب
                  </Button>
                </form>
              </div>
            ) : (
              <b>{r.state === 'APPROVED' ? 'تم فك الارتباط' : 'مرفوض · ' + r.decision}</b>
            )}
          </Card>
        )
      })}
    </>
  )
}
