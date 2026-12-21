import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '../application/signIn'
import { useSignIn } from '@/app/providers/session'
import { AuthLayout } from '@/app/layouts/AuthLayout'
import { Button } from '@/shared/components/ui/Button'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Checkbox } from '@/shared/components/forms/Checkbox'
import { Alert } from '@/shared/components/feedback/States'
export function LoginPage() {
  const [remember, setRemember] = useState(!!localStorage.getItem('teyar-email'))
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: localStorage.getItem('teyar-email') ?? '', password: '' },
  })
  const login = useSignIn()
  return (
    <AuthLayout>
      <form
        noValidate
        className="login"
        onSubmit={handleSubmit((values) => {
          login.mutate(values, {
            onSuccess: () => {
              if (remember) localStorage.setItem('teyar-email', values.email)
              else localStorage.removeItem('teyar-email')
            },
          })
        })}
      >
        <div className="intro">
          <h2>مرحباً بك في تيّار</h2>
          <p>بوابتك الرقمية لإدارة خدمات الكهرباء.</p>
        </div>
        <Input
          label="البريد الإلكتروني"
          type="email"
          icon={<Mail />}
          dir="ltr"
          autoComplete="username"
          placeholder="name@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="كلمة المرور"
          autoComplete="current-password"
          dir="ltr"
          placeholder="أدخل كلمة المرور"
          error={errors.password?.message}
          {...register('password')}
        />
        <div className="between options">
          <Checkbox
            label="تذكّر بريدي"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked)
              if (!e.target.checked) localStorage.removeItem('teyar-email')
            }}
          />
        </div>
        {login.isError && <Alert>{login.error.message}</Alert>}
        <Button type="submit" loading={login.isPending}>
          {login.isPending ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
          <ArrowLeft size={20} />
        </Button>
        <p style={{ textAlign: 'center' }}>
          ليس لديك حساب؟{' '}
          <Link className="text-link" to="/register">
            إنشاء حساب جديد
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
