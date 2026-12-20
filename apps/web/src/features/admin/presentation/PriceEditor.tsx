import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Button } from '@/shared/components/ui/Button'
import { Alert } from '@/shared/components/feedback/States'
import { money } from '@/shared/format'
import { updatePrices } from '../infrastructure/admin'
import type { Data } from '../domain/models'
export type Preview = { tariff: Data['tariffs'][number]; meters: string[] }
export function PriceEditor({
  preview: { tariff, meters },
  close,
  done,
}: {
  preview: Preview
  close: () => void
  done: () => void
}) {
  const previous = tariff.tiers.map((t) => t.price)
  const [values, set] = useState(previous.map(String)),
    [review, show] = useState(false)
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: (password: string) =>
      updatePrices(tariff.id, { previous, meters, prices: values.map(Number), password }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['region'] })
      done()
    },
    onError: () => client.invalidateQueries({ queryKey: ['region'] }),
  })
  const status = isAxiosError(action.error) ? action.error.response?.status : null
  return (
    <Dialog
      open
      title={'تعديل الأسعار · ' + tariff.name}
      onOpenChange={(v) => {
        if (!v && !action.isPending) close()
      }}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (!review) {
            show(true)
            return
          }
          if (!action.isPending)
            action.mutate(String(new FormData(e.currentTarget).get('password')))
        }}
      >
        <strong>عدد العدادات المرتبطة · {meters.length}</strong>
        {tariff.tiers.map((t, i) =>
          review ? (
            <div className="between detail" key={t.fromKwh}>
              <span>من {t.fromKwh} ك.و.س</span>
              <strong>
                {money(t.price)} ← {money(Number(values[i]))}
              </strong>
            </div>
          ) : (
            <Input
              key={t.fromKwh}
              label={'سعر الوحدة بدءاً من ' + t.fromKwh + ' ك.و.س · الحالي ' + money(t.price)}
              type="number"
              min={1}
              max={99999999}
              required
              value={values[i]}
              onChange={(e) => set(values.map((v, j) => (j === i ? e.target.value : v)))}
            />
          ),
        )}
        <p>
          يسري السعر فوراً على التقديرات وكل مسودة تُنشأ بعد الحفظ، حتى لدورة سابقة. تبقى المسودات
          والفواتير الموجودة بأسعارها الأصلية.
        </p>
        {review && (
          <>
            <PasswordInput
              required
              name="password"
              autoComplete="current-password"
              label="كلمة مرور المدير"
            />
            <Button
              variant="secondary"
              disabled={action.isPending}
              onClick={() => {
                show(false)
                action.reset()
              }}
            >
              رجوع للتعديل
            </Button>
          </>
        )}
        {action.isError && (
          <Alert>
            {status === 409
              ? 'تغيّرت البيانات. أغلق النافذة وأعد المعاينة.'
              : status === 403
                ? 'تحقق من كلمة المرور.'
                : 'تعذّر تأكيد الحفظ. راجع الأسعار.'}
          </Alert>
        )}
        <Button
          key={String(review)}
          type="submit"
          loading={action.isPending}
          disabled={status === 409 || values.every((v, i) => Number(v) === previous[i])}
        >
          {review ? 'تأكيد تغيير الأسعار' : 'معاينة التغيير'}
        </Button>
      </form>
    </Dialog>
  )
}
