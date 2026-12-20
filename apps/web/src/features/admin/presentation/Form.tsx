import type { ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Alert } from '@/shared/components/feedback/States'
import { Button } from '@/shared/components/ui/Button'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { save } from '../infrastructure/admin'
export function Form({
  path,
  title,
  children,
  confirm = false,
}: {
  path: string
  title: string
  children?: ReactNode
  confirm?: boolean
}) {
  const client = useQueryClient()
  const action = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const data = await save(path, new FormData(form))
      if (path !== 'settings') form.reset()
      return data
    },
    onSuccess: () =>
      Promise.all(['region', 'notice'].map((key) => client.invalidateQueries({ queryKey: [key] }))),
  })
  const status = isAxiosError(action.error) ? action.error.response?.status : null
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!action.isPending) action.mutate(e.currentTarget)
      }}
      onChange={() => {
        if (!action.isPending) action.reset()
      }}
    >
      {children}
      {confirm && (
        <PasswordInput
          label="كلمة مرور المدير للتأكيد"
          required
          name="password"
          autoComplete="current-password"
        />
      )}
      <Button type="submit" loading={action.isPending}>
        {title}
      </Button>
      {action.isError && (
        <Alert>
          {status === 409
            ? 'تعارض مع سجل موجود. راجع البيانات.'
            : status === 403
              ? 'تحقق من كلمة المرور والصلاحيات.'
              : 'تعذّر الحفظ. تحقق من الحقول والاتصال.'}
        </Alert>
      )}
      {action.isSuccess && (
        <strong role="status" className="positive">
          {action.data.created == null
            ? 'تم الحفظ بنجاح'
            : 'مسودات جديدة ' +
              action.data.created +
              ' · قراءات ناقصة أو غير صالحة ' +
              action.data.skipped}
        </strong>
      )}
    </form>
  )
}
