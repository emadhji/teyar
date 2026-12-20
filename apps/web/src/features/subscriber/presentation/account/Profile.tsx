import { useState } from 'react'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Switch } from '@/shared/components/forms/Switch'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { date } from '@/shared/format'
import { portal } from '../../infrastructure/portal'
import type { Account, Session } from '../../domain/models'
import { Detail, Feedback, Result } from '../Shared'
import { useAction, useResource } from '../usePortal'

function Contact({ account }: { account: Account }) {
  const [email, setEmail] = useState(account.email),
    [phone, setPhone] = useState(account.phone ?? ''),
    [password, setPassword] = useState('')
  const update = useAction(async () => {
    await portal.contact(email.trim(), phone.trim(), password)
    setPassword('')
  })
  return (
    <Card>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          update.mutate()
        }}
      >
        <h2>بيانات التواصل</h2>
        <Detail title="الاسم" value={account.name} />
        <Detail title="رقم الاشتراك" value={account.subscriber.accountNo} />
        <Input
          label="البريد الإلكتروني للدخول"
          dir="ltr"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="رقم الهاتف"
          placeholder="من 7 إلى 15 رقماً"
          dir="ltr"
          type="tel"
          pattern="[+]?[0-9]{7,15}"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <PasswordInput
          autoComplete="current-password"
          label="كلمة المرور للتأكيد"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={update.isPending}>
          حفظ البيانات
        </Button>
        <Feedback action={update} success="تم تحديث الحساب" />
      </form>
    </Card>
  )
}
function ChangePassword() {
  const [old, setOld] = useState(''),
    [next, setNext] = useState(''),
    [again, setAgain] = useState('')
  const change = useAction(async () => {
    if (next !== again) throw new Error('كلمتا المرور غير متطابقتين.')
    if (old === next || new TextEncoder().encode(next).length > 72)
      throw new Error('اختر كلمة مختلفة لا تتجاوز 72 بايت.')
    await portal.password(old, next)
    window.location.replace('/login')
  })
  return (
    <Card>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          change.mutate()
        }}
      >
        <h2>تغيير كلمة المرور</h2>
        <p>استخدم 12 محرفاً على الأقل. بعد التغيير ستحتاج إلى تسجيل الدخول مجدداً على كل أجهزتك.</p>
        <PasswordInput
          label="كلمة المرور الحالية"
          autoComplete="current-password"
          required
          value={old}
          onChange={(e) => setOld(e.target.value)}
        />
        <PasswordInput
          label="كلمة المرور الجديدة"
          autoComplete="new-password"
          minLength={12}
          required
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <PasswordInput
          label="تأكيد كلمة المرور الجديدة"
          autoComplete="new-password"
          required
          value={again}
          onChange={(e) => setAgain(e.target.value)}
        />
        <Button variant="secondary" type="submit" loading={change.isPending}>
          تغيير كلمة المرور
        </Button>
        <Feedback action={change} />
      </form>
    </Card>
  )
}
function Preferences({ account }: { account: Account }) {
  const [finance, setFinance] = useState(account.notifyFinance),
    [support, setSupport] = useState(account.notifySupport)
  const save = useAction(() => portal.preferences(finance, support))
  return (
    <Card className="stack">
      <h2>الإشعارات داخل المنصة</h2>
      <Switch
        label="الفواتير والشحن والمدفوعات"
        checked={finance}
        onChange={(e) => {
          setFinance(e.target.checked)
          save.reset()
        }}
      />
      <Switch
        label="متابعة الاعتراضات واستقبال البلاغات"
        checked={support}
        onChange={(e) => {
          setSupport(e.target.checked)
          save.reset()
        }}
      />
      <Button onClick={() => save.mutate()} loading={save.isPending}>
        حفظ التفضيلات
      </Button>
      <Feedback action={save} success="تم الحفظ" />
    </Card>
  )
}
function SessionRow({ session }: { session: Session }) {
  const revoke = useAction(() => portal.revoke(session.id))
  return (
    <div>
      <div className="between detail">
        <span>
          {session.createdAt
            ? new Date(session.createdAt).toLocaleString('ar-SY-u-nu-latn')
            : 'جلسة سابقة'}
          <p>تنتهي في {date(session.expiresAt)}</p>
        </span>
        {session.current ? (
          <b className="positive">الجلسة الحالية</b>
        ) : (
          <Button variant="danger" loading={revoke.isPending} onClick={() => revoke.mutate()}>
            إنهاء الجلسة
          </Button>
        )}
      </div>
      <Feedback action={revoke} />
    </div>
  )
}
function Sessions() {
  const sessions = useResource('sessions', portal.sessions)
  return (
    <Card>
      <h2>الجلسات النشطة</h2>
      <Result query={sessions}>
        {(list) => list.map((s) => <SessionRow session={s} key={s.id} />)}
      </Result>
      <p>تسجيل الخروج من القائمة ينهي جميع الجلسات.</p>
    </Card>
  )
}
export function Profile({ settings }: { settings: boolean }) {
  const account = useResource('account', portal.profile)
  return (
    <Result query={account}>
      {(data) => (
        <div className="two-col align-start">
          {settings ? (
            <>
              <Preferences account={data} />
              <Sessions />
            </>
          ) : (
            <>
              <Contact account={data} />
              <ChangePassword />
            </>
          )}
        </div>
      )}
    </Result>
  )
}
