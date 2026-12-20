import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { AuthLayout } from '@/app/layouts/AuthLayout'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Select } from '@/shared/components/forms/Select'
import { Button } from '@/shared/components/ui/Button'
import { Alert, ErrorState } from '@/shared/components/feedback/States'
import { onboarding } from '../infrastructure/service'
import { normalizeNumber } from '../domain/models'
import './links.css'
export default function Register() {
  const areas = useQuery({ queryKey: ['public-areas'], queryFn: onboarding.areas })
  const [error, set] = useState('')
  const submit = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const f = new FormData(form),
        value = (k: string) => String(f.get(k) ?? '')
      const password = value('password')
      if (password !== value('again')) return set('كلمتا المرور غير متطابقتين.')
      if (password.trim().length < 12 || new TextEncoder().encode(password).length > 72)
        return set('اختر كلمة مرور من 12 محرفاً على الأقل ولا تتجاوز 72 بايت.')
      const phone = normalizeNumber(value('phone').trim())
      if (!/^\+?[0-9]{7,15}$/.test(phone)) return set('أدخل رقم هاتف من 7 إلى 15 رقماً.')
      await onboarding.register({
        name: value('name').trim(),
        email: value('email').trim(),
        phone,
        password,
        areaId: Number(value('areaId')),
      })
      form.reset()
      return true
    },
  })
  return (
    <AuthLayout>
      {submit.data ? (
        <div className="login">
          <h1>تم إنشاء حسابك</h1>
          <p>سجّل الدخول لربط عدادك الإلكتروني. يمكنك أيضاً تأجيل الربط إلى وقت لاحق.</p>
          <Link className="btn primary" to="/login">
            تسجيل الدخول
          </Link>
        </div>
      ) : (
        <form
          className="login register"
          onSubmit={(e) => {
            e.preventDefault()
            set('')
            if (!submit.isPending) submit.mutate(e.currentTarget)
          }}
        >
          <h1>حساب مشترك جديد</h1>
          <Input
            name="name"
            label="الاسم الكامل"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
          />
          <Input name="phone" label="رقم الهاتف" type="tel" dir="ltr" autoComplete="tel" required />
          <Input
            name="email"
            label="البريد الإلكتروني"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
          />
          {areas.isError ? (
            <ErrorState retry={areas.refetch} />
          ) : (
            <Select required label="منطقة السكن" name="areaId" defaultValue="">
              <option value="">اختر منطقتك</option>
              {areas.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          )}
          <PasswordInput
            name="password"
            label="كلمة المرور · 12 محرفاً على الأقل"
            autoComplete="new-password"
            required
            minLength={12}
          />
          <PasswordInput
            name="again"
            label="تأكيد كلمة المرور"
            autoComplete="new-password"
            required
          />
          {error && <Alert>{error}</Alert>}
          {submit.isError && (
            <Alert>
              {isAxiosError(submit.error) && submit.error.response?.status === 409
                ? 'البريد مستخدم أو تغيّرت بيانات المنطقة.'
                : 'تعذّر التسجيل. تحقق من البيانات والاتصال.'}
            </Alert>
          )}
          <Button type="submit" disabled={!areas.data?.length} loading={submit.isPending}>
            إنشاء الحساب
          </Button>
          <Link to="/login" className="text-link">
            العودة لتسجيل الدخول
          </Link>
        </form>
      )}
    </AuthLayout>
  )
}
