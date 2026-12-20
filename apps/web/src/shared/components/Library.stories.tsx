import { useState } from 'react'
import { Bell, Gauge, Mail } from 'lucide-react'
import { Input } from './forms/Input'
import { Checkbox } from './forms/Checkbox'
import { PasswordInput } from './forms/PasswordInput'
import { DatePicker } from './forms/DatePicker'
import { Select } from './forms/Select'
import { SearchInput } from './forms/SearchInput'
import { Switch } from './forms/Switch'
import { Brand } from './ui/Brand'
import { Button } from './ui/Button'
import { IconButton } from './ui/IconButton'
import { Badge } from './ui/Badge'
import { Avatar } from './ui/Avatar'
import { Card } from './ui/Card'
import { StatisticsCard } from './ui/StatisticsCard'
import { Tooltip } from './ui/Tooltip'
import { Drawer } from './ui/Drawer'
import { Dialog } from './ui/Dialog'
import { ConfirmDialog } from './feedback/ConfirmDialog'
import {
  Alert,
  EmptyState,
  LoadingSpinner,
  NetworkError,
  Skeleton,
  Toast,
  ErrorState,
} from './feedback/States'
import { DataTable } from './tables/DataTable'
import { Tabs } from './navigation/Tabs'
import { ConsumptionChart } from './charts/ConsumptionChart'

export default { title: 'تيار/المكتبة', tags: ['autodocs'] }
export function Identity() {
  return (
    <Card>
      <Brand />
      <div className="between">
        {['navy', 'yellow', 'blue', 'positive', 'warning', 'negative'].map((name) => (
          <div key={name}>
            <div
              style={{ background: 'var(--' + name + ')', height: 48, width: 80, borderRadius: 12 }}
            />
            {name}
          </div>
        ))}
      </div>
    </Card>
  )
}
export function Forms() {
  return (
    <>
      <Input label="البريد الإلكتروني" icon={<Mail />} placeholder="name@example.com" />
      <Input label="بريد غير صالح" error="تحقق من عنوان البريد" />
      <PasswordInput label="كلمة المرور" />
      <SearchInput label="بحث" />
      <Select label="الحالة">
        <option>الكل</option>
        <option>متصل</option>
      </Select>
      <DatePicker label="تاريخ القراءة" />
      <Checkbox label="تذكّر بريدي" />
      <Switch label="الإشعارات" />
    </>
  )
}
export function Feedback() {
  return (
    <>
      <Skeleton />
      <LoadingSpinner />
      <EmptyState />
      <Alert>حدث خطأ في الإدخال</Alert>
      <Toast>تم الحفظ</Toast>
      <ErrorState retry={() => location.reload()} />
      <NetworkError />
    </>
  )
}
export function Navigation() {
  return (
    <>
      <div className="between">
        <Avatar name="نور" />
        <Tooltip text="الإشعارات">
          <IconButton label="الإشعارات">
            <Bell />
          </IconButton>
        </Tooltip>
      </div>
      <Tabs
        tabs={[
          { title: 'الفواتير', content: 'ملخص الفواتير' },
          { title: 'العدادات', content: 'ملخص العدادات' },
        ]}
      />
    </>
  )
}
export function Overlays() {
  const [active, set] = useState('')
  const props = (title: string) => ({ title, open: title === active, onOpenChange: () => set('') })
  return (
    <>
      {['نافذة', 'تأكيد', 'قائمة جانبية'].map((name) => (
        <Button key={name} onClick={() => set(name)}>
          {name}
        </Button>
      ))}
      <Dialog {...props('نافذة')}>بيانات الحساب</Dialog>
      <ConfirmDialog {...props('تأكيد')} confirm={() => set('')}>
        هل تريد المتابعة؟
      </ConfirmDialog>
      <Drawer {...props('قائمة جانبية')}>
        <EmptyState />
      </Drawer>
    </>
  )
}
export function Data() {
  return (
    <>
      <StatisticsCard title="العدادات" value="12" icon={Gauge} />
      <Card>
        <ConsumptionChart
          data={[
            { cycle: '2026-02', kwh: 112 },
            { cycle: '2026-04', kwh: 221 },
            { cycle: '2026-06', kwh: 150 },
          ]}
        />
      </Card>
      <Card>
        <DataTable
          columns={['العداد', 'الحالة']}
          rows={Array.from({ length: 12 }, (_, i) => [
            String(i + 1),
            <Badge tone={i % 2 ? 'positive' : 'warning'}>{i % 2 ? 'متصل' : 'قيد المراجعة'}</Badge>,
          ])}
        />
      </Card>
    </>
  )
}
