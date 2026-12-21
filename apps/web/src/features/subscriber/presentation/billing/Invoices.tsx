import { Input } from '@/shared/components/forms/Input'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { Badge } from '@/shared/components/ui/Badge'
import { DatePicker } from '@/shared/components/forms/DatePicker'
import { Select } from '@/shared/components/forms/Select'
import { DataTable } from '@/shared/components/tables/DataTable'
import { money, date } from '@/shared/format'
import { useBills, useWallet } from '../usePortal'
import { Result } from '../Shared'
import { DocumentPanel } from './DocumentPanel'
import { PaymentDialog } from './PaymentDialog'
import { billDocument, status } from './document'
import type { Bill } from '../../domain/models'
export function BillList({ bills }: { bills: Bill[] }) {
  return (
    <DataTable
      columns={['الدورة', 'العداد', 'الاستحقاق', 'المبلغ', 'الحالة', 'التفاصيل']}
      rows={bills.map((b) => [
        b.cycleId,
        b.meterNo,
        date(b.cycle.dueAt),
        money(b.total),
        <Badge tone={b.payment ? 'positive' : status(b) === 'متأخرة' ? 'negative' : 'warning'}>
          {status(b)}
        </Badge>,
        <Link className="text-link" to={'/subscriber/invoices?id=' + b.id}>
          عرض الفاتورة
        </Link>,
      ])}
    />
  )
}
export function Invoices() {
  const [params] = useSearchParams(),
    [selected, set] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('')
  const [query, search] = useState('')
  const [pay, setPay] = useState(false)
  const bills = useBills(),
    wallet = useWallet()
  return (
    <Result query={bills}>
      {(list) => {
        const bill = list.find((b) => b.id === Number(params.get('id')))
        if (bill)
          return (
            <Card className="stack">
              <Link className="text-link" to="/subscriber/invoices">
                العودة إلى الفواتير
              </Link>
              <DocumentPanel doc={billDocument(bill)} />
              <div className="actions">
                {bill.payment ? (
                  <Link className="btn primary" to={'/subscriber/payments?id=' + bill.id}>
                    إيصال السداد
                  </Link>
                ) : (
                  <Button disabled={!bill.total} onClick={() => setPay(true)}>
                    الدفع من المحفظة
                  </Button>
                )}
                <Link className="btn secondary" to={'/subscriber/objections?invoice=' + bill.id}>
                  تقديم اعتراض
                </Link>
              </div>
              {pay && (
                <Result query={wallet}>
                  {(w) => (
                    <PaymentDialog balance={w.balance} bill={bill} close={() => setPay(false)} />
                  )}
                </Result>
              )}
            </Card>
          )
        if (params.has('id')) return <Card>الفاتورة غير متاحة لهذا الحساب.</Card>
        const filtered = list.filter(
          (b) =>
            [b.cycleId, String(b.id), b.meterNo].some((v) => v.includes(query.trim())) &&
            (!selected || status(b) === selected) &&
            (!from || b.issuedAt.slice(0, 10) >= from) &&
            (!to || b.issuedAt.slice(0, 10) <= to),
        )
        return (
          <Card className="stack">
            <Input
              label="بحث برقم الفاتورة أو العداد أو الدورة"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <div className="filters">
              <Select label="الحالة" value={selected} onChange={(e) => set(e.target.value)}>
                <option value="">كل الحالات</option>
                {['مستردة', 'مدفوعة', 'مستحقة', 'متأخرة'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
              <DatePicker
                label="صدرت من"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
              />
              <DatePicker
                label="إلى"
                value={to}
                min={from}
                onChange={(e) => setTo(e.target.value)}
              />
            </div>
            <BillList key={query + selected + from + to} bills={filtered} />
          </Card>
        )
      }}
    </Result>
  )
}
