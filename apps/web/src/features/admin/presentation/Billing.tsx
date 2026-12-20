import { PriceEditor, type Preview } from './PriceEditor'
import { useState } from 'react'
import { Card } from '@/shared/components/ui/Card'
import { Input } from '@/shared/components/forms/Input'
import { Select } from '@/shared/components/forms/Select'
import { DataTable } from '@/shared/components/tables/DataTable'
import { Meters } from '@/features/accountant/presentation/Meters'
import type { Data } from '../domain/models'
import { date, money } from '@/shared/format'
import { Form } from './Form'
import { AreaSelect } from './Accounts'
export function Registry({ data: d }: { data: Data }) {
  return (
    <>
      <Meters data={d} />
      <Card>
        <Form title="ربط عداد جديد" path="meters">
          <div className="two-col">
            <Input label="رقم العداد" name="number" required pattern="[0-9]{6}" />
            <Select label="المشترك" name="subscriberId" required>
              <option value="">اختر المشترك</option>
              {d.subscribers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.accountNo} · {s.user.name}
                </option>
              ))}
            </Select>
            <AreaSelect data={d} />
            <Select label="التعرفة" name="tariffId" required>
              <option value="">اختر التعرفة</option>
              {d.tariffs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <p>يظهر العداد ضمن «بانتظار أول قراءة» حتى تصل أول قراءة إلكترونية.</p>
        </Form>
      </Card>
    </>
  )
}
export function Tariffs({ data: d }: { data: Data }) {
  const [preview, edit] = useState<Preview>(),
    [message, notify] = useState('')
  const [query, search] = useState('')
  const [meter, pick] = useState(d.meters[0]?.number),
    [tariff, set] = useState(d.tariffs[0]?.id)
  return (
    <>
      {preview && (
        <PriceEditor
          preview={preview}
          close={() => edit(undefined)}
          done={() => {
            notify(
              'تم تحديث أسعار ' + preview.tariff.name + ' · عدد العدادات ' + preview.meters.length,
            )
            edit(undefined)
          }}
        />
      )}
      <Card className="stack">
        <Input
          label="بحث باسم التعرفة أو رمزها"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {message && (
          <strong role="status" className="positive">
            {message}
          </strong>
        )}
        <DataTable
          key={query}
          columns={['الرمز', 'التعرفة', 'بداية الشريحة بالكيلوواط الساعي وسعر الوحدة', 'الأسعار']}
          rows={d.tariffs
            .filter((t) => (t.name + t.code).toLowerCase().includes(query.trim().toLowerCase()))
            .map((t) => [
              t.code,
              t.name,
              t.tiers.map((tier) => (
                <p key={tier.fromKwh}>
                  من {tier.fromKwh} · {money(tier.price)}
                </p>
              )),
              <button
                className="text-link"
                onClick={() => {
                  notify('')
                  edit({
                    tariff: t,
                    meters: d.meters.filter((m) => m.tariff.id === t.id).map((m) => m.number),
                  })
                }}
              >
                تعديل الأسعار
              </button>,
            ])}
        />
      </Card>
      <div className="two-col align-start">
        <Card>
          <Form path="tariffs" title="إضافة تعرفة">
            <Input name="code" label="رمز التعرفة" required minLength={2} />
            <Input name="name" label="اسم التعرفة" required />
            <label className="field">
              كل سطر يحدّد بداية الشريحة وسعر الوحدة بدءاً من صفر
              <textarea dir="ltr" name="tiers" placeholder={'0:100\n200:200'} required />
            </label>
          </Form>
        </Card>
        {meter && tariff && (
          <Card>
            <Form title="تطبيق التعرفة على العداد" path={'meters/' + meter + '/tariff/' + tariff}>
              <Select
                label="العداد وتعرفته الحالية"
                value={meter}
                onChange={(e) => pick(e.target.value)}
              >
                {d.meters.map((m) => (
                  <option key={m.number} value={m.number}>
                    {m.number} · {m.tariff.name}
                  </option>
                ))}
              </Select>
              <Select
                label="التعرفة الجديدة"
                value={tariff}
                onChange={(e) => set(Number(e.target.value))}
              >
                {d.tariffs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <p>
                يتغير التقدير والفواتير التي ستُنشأ لاحقاً. تبقى الفواتير والمسودات الحالية كما هي.
              </p>
            </Form>
          </Card>
        )}
      </div>
    </>
  )
}
export function Cycles({ data: d }: { data: Data }) {
  return (
    <>
      <Card>
        <DataTable
          columns={['الدورة', 'البداية', 'الإقفال', 'الاستحقاق', 'الفواتير', 'توليد']}
          rows={d.cycles.map((c) => [
            c.id,
            date(c.startsAt),
            date(c.endsAt),
            date(c.dueAt),
            d.bills.filter((b) => b.cycleId === c.id).length,
            <Form key={c.id} title="إنشاء المسودات" path={'cycles/' + c.id + '/drafts'} />,
          ])}
        />
      </Card>
      <Card>
        <Form path="cycles" title="إضافة دورة">
          <div className="two-col">
            <Input label="رمز الدورة" type="month" name="id" required />
            {['startsAt', 'endsAt', 'dueAt'].map((name, i) => (
              <Input
                key={name}
                type="date"
                name={name}
                required
                label={['البداية', 'الإقفال', 'الاستحقاق'][i]}
              />
            ))}
          </div>
          <p>لا تُنشأ المسودة إلا عند توفر قراءتي البداية والإقفال. تُستبعد الفواتير الموجودة.</p>
        </Form>
      </Card>
    </>
  )
}
