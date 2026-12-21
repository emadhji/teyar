import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/shared/components/ui/Button'
import { http } from '@/shared/infrastructure/api'
import type { Invoice } from '../domain/models'
export function Remind({ bill }: { bill: Invoice }) {
  const client = useQueryClient()
  const recent = bill.remindedAt && Date.now() - Date.parse(bill.remindedAt) < 86400000
  const action = useMutation({
    mutationFn: () => http.post('/invoices/' + bill.id + '/remind'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['region'] }),
  })
  return (
    <div>
      {recent || action.isSuccess ? (
        <span className="positive">أُرسل تذكير خلال آخر 24 ساعة</span>
      ) : (
        <Button loading={action.isPending} onClick={() => action.mutate()}>
          إرسال تذكير بالسداد
        </Button>
      )}
      {action.isError && (
        <p role="alert">
          تعذر التذكير. راجع حالة الفاتورة وتفضيلات الإشعارات. يُسمح بتذكير واحد يومياً.
        </p>
      )}
    </div>
  )
}
