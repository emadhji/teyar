import { Customer } from '@/features/onboarding/presentation/Customer'
import { Link, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { Input } from '@/shared/components/forms/Input'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Select } from '@/shared/components/forms/Select'
import { roleNames } from '@/features/auth/domain/account'
import type { Data } from '../domain/models'
import { Form } from './Form'
export function Areas({ data: d }: { data: Data }) {
  return (
    <>
      <Card>
        <Form title="إضافة منطقة" path="areas">
          <Input label="اسم المنطقة" name="name" required minLength={2} />
        </Form>
      </Card>
      <Card>
        <DataTable
          columns={['المنطقة', 'العدادات', 'المشتركون', 'المحاسبون النشطون']}
          rows={d.areas.map((a) => [
            a.name,
            d.meters.filter((m) => m.area.name === a.name).length,
            d.users.filter((u) => u.role === 'SUBSCRIBER' && u.areaId === a.id).length,
            d.users
              .filter((u) => u.role === 'ACCOUNTANT' && u.areaId === a.id && u.active)
              .map((u) => u.name)
              .join('، ') || '—',
          ])}
        />
      </Card>
    </>
  )
}
export function AreaSelect({ data, id }: { data: Data; id?: number }) {
  return (
    <Select required name="areaId" label="المنطقة" defaultValue={id ?? ''}>
      <option value="">اختر المنطقة</option>
      {data.areas.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </Select>
  )
}
export function Accounts({ data: d, self, sub }: { data: Data; self: number; sub: boolean }) {
  const [id, set] = useState(0),
    [search, filter] = useState('')
  const [params] = useSearchParams()
  const customerId = Number(params.get('id'))
  if (sub && customerId)
    return (
      <>
        <Link className="text-link" to="/admin/subscribers">
          العودة إلى المشتركين
        </Link>
        <Customer key={customerId} id={customerId} />
      </>
    )
  const selected = d.users.find((u) => u.id === id)
  const users = d.users.filter(
    (u) =>
      (!params.has('empty') || !d.meters.some((m) => m.subscriberId === u.id)) &&
      (!sub || u.role === 'SUBSCRIBER') &&
      (u.name + u.email + (d.subscribers.find((s) => s.id === u.id)?.accountNo ?? '')).includes(
        search.trim(),
      ),
  )
  return (
    <>
      <Card className="stack">
        {params.has('empty') && (
          <Link className="text-link" to="/admin/subscribers">
            مشتركون بلا عدادات · عرض الجميع
          </Link>
        )}
        <Input
          label="بحث بالاسم أو البريد أو رقم الحساب الداخلي"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
        <DataTable
          key={search}
          columns={[
            'الاسم',
            sub ? 'رقم الحساب' : 'الدور',
            'البريد',
            'منطقة الحساب',
            ...(sub ? ['العدادات ومناطق الخدمة', 'الملف'] : []),
            'الحالة',
            'التحكم',
          ]}
          rows={users.map((u) => [
            u.name,
            sub ? d.subscribers.find((s) => s.id === u.id)?.accountNo : roleNames[u.role],
            u.email,
            d.areas.find((a) => a.id === u.areaId)?.name ||
              (u.role === 'ADMIN' ? 'كل المناطق' : 'غير محددة'),
            ...(sub
              ? [
                  d.meters
                    .filter((m) => m.subscriberId === u.id)
                    .map((m) => m.number + ' · ' + m.area.name)
                    .join('، ') || '—',
                  <Link className="text-link" to={'?id=' + u.id}>
                    ملف المشترك
                  </Link>,
                ]
              : []),
            u.active ? 'نشط' : 'معطّل',
            u.id === self ? (
              'حسابك'
            ) : (
              <button className="text-link" onClick={() => set(u.id)}>
                إدارة
              </button>
            ),
          ])}
        />
      </Card>
      {selected && (
        <Card className="stack" key={id + String(selected.active) + selected.areaId}>
          <h2>{selected.name}</h2>
          <Form path="access" title={selected.active ? 'تعطيل الحساب' : 'تفعيل الحساب'} confirm>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="areaId" value="0" />
            <input type="hidden" name="action" value={selected.active ? 'disable' : 'enable'} />
          </Form>
          {selected.role !== 'ADMIN' && (
            <Form path="access" title="حفظ المنطقة وإنهاء جلسات الحساب" confirm>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="action" value="assign" />
              <AreaSelect data={d} id={selected.areaId ?? undefined} />
            </Form>
          )}
        </Card>
      )}
      <Card>
        <Form path="users" title={sub ? 'إنشاء مشترك ومحفظة' : 'إنشاء حساب موظف'} confirm>
          <div className="two-col">
            <Input label="الاسم" required name="name" />
            <Input label="البريد الإلكتروني" type="email" required name="email" />
            {sub ? (
              <>
                <Input label="رقم الحساب الداخلي" required name="accountNo" />
                <input type="hidden" name="role" value="SUBSCRIBER" />
                <AreaSelect data={d} />
              </>
            ) : (
              <>
                <input type="hidden" name="accountNo" value="" />
                <Select label="صلاحيات الموظف" name="role">
                  <option value="ACCOUNTANT">محاسب</option>
                  <option value="ADMIN">مدير النظام</option>
                </Select>
                <Select label="المنطقة للمحاسب فقط" name="areaId">
                  <option value="0">كل المناطق للمدير</option>
                  {d.areas.map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </>
            )}
            <PasswordInput
              name="initial"
              autoComplete="new-password"
              label="كلمة مرور الحساب الجديد · 12 محرفاً على الأقل"
              required
              minLength={12}
            />
          </div>
        </Form>
      </Card>
    </>
  )
}
