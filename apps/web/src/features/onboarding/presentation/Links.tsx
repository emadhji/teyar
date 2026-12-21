import { useMeters } from '@/features/subscriber/presentation/usePortal'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '@/shared/components/ui/Card'
import { Input } from '@/shared/components/forms/Input'
import { Button } from '@/shared/components/ui/Button'
import { Alert, Skeleton, ErrorState } from '@/shared/components/feedback/States'
import { date } from '@/shared/format'
import { onboarding } from '../infrastructure/service'
import { normalizeNumber } from '../domain/models'
import './links.css'
export const labels = { PENDING: 'قيد المراجعة', APPROVED: 'تم الربط', REJECTED: 'مرفوض' }
export function useRequests() {
  return useQuery({
    queryKey: ['meter-links'],
    queryFn: onboarding.requests,
    refetchOnMount: 'always',
    refetchInterval: 20000,
  })
}
export function Welcome() {
  const [later, set] = useState(false)
  const requests = useRequests()
  const pending = requests.data?.find((r) => r.state === 'PENDING')
  if (later)
    return (
      <Link className="text-link" to="/subscriber/links">
        ربط عداد إلكتروني
      </Link>
    )
  return (
    <Card className="balance">
      <h2>{pending ? 'طلب الربط قيد المراجعة' : 'مرحباً بك في تيّار'}</h2>
      <p>
        ✓ إنشاء الحساب · ✓ تحديد المنطقة ·{' '}
        {pending ? '✓ إرسال الطلب · بانتظار الموافقة' : 'الخطوة التالية ربط عداد'}
      </p>
      <span>
        {pending
          ? 'رقم العداد ' + pending.meterNo + ' · سنُشعرك بالقرار.'
          : 'لم تربط عدادك بعد. أرسل طلباً لمتابعة استهلاكك وفواتيرك.'}
      </span>
      <div className="actions">
        <Link className="btn primary" to="/subscriber/links">
          {pending ? 'متابعة الطلب' : 'ربط عدادي'}
        </Link>
        <button onClick={() => set(true)}>لاحقاً</button>
      </div>
    </Card>
  )
}
function MeterGuide() {
  return (
    <Card className="stack">
      <h2>أين أجد رقم العداد؟</h2>
      <p>
        ابحث عن الرقم التسلسلي بجوار الرمز الشريطي على العداد أو في فاتورة الكهرباء. صيغة الرقم في
        النسخة التجريبية ستة أرقام.
      </p>
      <svg
        viewBox="0 0 340 164"
        role="img"
        aria-label="مثال توضيحي يشير إلى رقم العداد تحت الرمز الشريطي"
        className="meter-guide"
        direction="ltr"
      >
        <rect x="14" y="6" width="146" height="152" rx="15" fill="#e1e9f3" stroke="#8da4be" />
        <rect x="32" y="26" width="110" height="34" rx="5" fill="#344966" />
        <path d="M37 73h100" stroke="#91a2bc" />
        <rect x="29" y="85" width="116" height="60" rx="6" fill="white" />
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            d={'M' + (41 + i * 4) + ' 92v20'}
            stroke="#122238"
            strokeWidth={(i % 3) + 1}
          />
        ))}
        <rect x="41" y="116" width="92" height="24" rx="4" fill="#ffd600" />
        <text x="87" y="134" fontSize="16" fontWeight="bold" textAnchor="middle" fill="#102440">
          100254
        </text>
        <path
          d="M144 128h110V99m-98 19-12 10 12 10"
          stroke="var(--signal)"
          strokeWidth="3"
          fill="none"
        />
        <text x="255" y="87" textAnchor="middle" fill="currentColor">
          رقم العداد
        </text>
      </svg>
      <small>رسم توضيحي فقط. للتجربة استخدم رقماً غير مرتبط، مثل 100254.</small>
    </Card>
  )
}
export function Links() {
  const meters = useMeters()
  const requests = useRequests(),
    client = useQueryClient()
  const [meter, set] = useState('')
  const action = useMutation({
    mutationFn: () => onboarding.submit(meter),
    onSuccess: async () => {
      set('')
      await client.invalidateQueries({ queryKey: ['meter-links'] })
    },
  })
  return (
    <>
      <div className="two-col align-start">
        <Card>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (!action.isPending) action.mutate()
            }}
          >
            <h2>طلب ربط عداد إلكتروني</h2>
            <Input
              name="number"
              label="رقم العداد · 6 أرقام"
              dir="ltr"
              inputMode="numeric"
              placeholder="100254"
              pattern="[0-9]{6}"
              required
              value={meter}
              onChange={(e) => {
                action.reset()
                set(normalizeNumber(e.target.value.trim()))
              }}
            />
            <p>يتحقق المدير من الملكية قبل الربط. يمكنك ربط أكثر من عداد بتقديم طلب لكل عداد.</p>
            <Button type="submit" loading={action.isPending}>
              إرسال طلب الربط
            </Button>
            {action.isError && (
              <Alert>تعذّر تقديم الطلب. تأكد من صحة الرقم وأنه غير مرتبط أو قيد المراجعة.</Alert>
            )}
            {action.isSuccess && (
              <strong role="status" className="positive">
                أُرسل الطلب إلى المدير بنجاح.
              </strong>
            )}
          </form>
        </Card>
        <MeterGuide />
      </div>
      <Card className="stack">
        <h2>طلبات الربط</h2>
        {requests.isPending ? (
          <Skeleton />
        ) : requests.isError ? (
          <ErrorState retry={requests.refetch} />
        ) : !requests.data.length ? (
          <p>لم ترسل طلبات بعد.</p>
        ) : (
          requests.data.map((r) => (
            <div key={r.id} className="detail">
              <div className="between">
                <b>
                  عداد {r.meterNo} · {date(r.createdAt)}
                </b>
                <strong>{r.state === 'APPROVED' ? 'تمت الموافقة' : labels[r.state]}</strong>
              </div>
              {r.reason && <p>سبب الرفض · {r.reason}</p>}
              {r.state === 'APPROVED' && meters.data?.some((m) => m.number === r.meterNo) && (
                <Link className="text-link" to={'/subscriber/meters?meter=' + r.meterNo}>
                  عرض العداد
                </Link>
              )}
            </div>
          ))
        )}
      </Card>
    </>
  )
}
