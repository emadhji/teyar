import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Alert } from '@/shared/components/feedback/States'
import { Badge } from '@/shared/components/ui/Badge'
import type { Invoice } from '../domain/models'
import { Select } from '@/shared/components/forms/Select'
import type { Cycle } from '@/shared/domain/billing'
export const labels = {
  DRAFT: 'مسودة',
  REVIEW: 'للمراجعة',
  ISSUED: 'غير مدفوعة',
  PAID: 'مدفوعة',
  REFUNDED: 'مستردة',
}
export const state = (b: Invoice) => (b.payment?.refund ? 'REFUNDED' : b.status)
export function Status({ bill }: { bill: Invoice }) {
  const s = state(bill)
  return (
    <Badge
      tone={
        s === 'REVIEW'
          ? 'negative'
          : s === 'DRAFT'
            ? 'warning'
            : s === 'PAID'
              ? 'positive'
              : 'neutral'
      }
    >
      {labels[s]}
    </Badge>
  )
}
export function CycleFilter({
  cycles,
  value,
  set,
}: {
  cycles: Cycle[]
  value: string
  set: (s: string) => void
}) {
  return (
    <Select label="دورة الفوترة" value={value} onChange={(e) => set(e.target.value)}>
      <option value="">جميع الدورات</option>
      {cycles.map((c) => (
        <option key={c.id}>{c.id}</option>
      ))}
    </Select>
  )
}
export function useOperation(run: () => Promise<unknown>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await run()
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['region'] }),
    retry: false,
  })
}
export function Outcome({
  operation,
  success,
}: {
  operation: { error: unknown; isSuccess: boolean }
  success: string
}) {
  const error = operation.error
  if (error) {
    const status = isAxiosError(error) ? error.response?.status : null
    return (
      <Alert>
        {status === 403
          ? 'تحقّق من كلمة المرور وصلاحية الحساب.'
          : status === 409
            ? 'لا توجد دفعة قابلة للاسترداد.'
            : status === 404
              ? 'تغيّرت حالة السجل أو لم يعد متاحاً.'
              : status === 400
                ? 'تحقق من الحقول.'
                : 'تعذّر تأكيد النتيجة. راجع السجل قبل إعادة المحاولة.'}
      </Alert>
    )
  }
  return operation.isSuccess ? (
    <strong className="positive" role="status">
      {success}
    </strong>
  ) : null
}
