import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Banknote, Undo2, ReceiptText, Wallet } from 'lucide-react'
import { Card } from '@/shared/components/ui/Card'
import { StatisticsCard } from '@/shared/components/ui/StatisticsCard'
import { Button } from '@/shared/components/ui/Button'
import { Select } from '@/shared/components/forms/Select'
import { DatePicker } from '@/shared/components/forms/DatePicker'
import { DataTable } from '@/shared/components/tables/DataTable'
import { money, date } from '@/shared/format'
import { movements, totals } from '../application/summary'
import type { Invoice, Region } from '../domain/models'
import { CycleFilter } from './Common'
export function MoneyStats({ bills }: { bills: Invoice[] }) {
  const t = totals(bills)
  return (
    <div className="stats">
      <StatisticsCard title="صافي التحصيل" value={money(t.net)} icon={Wallet} />
      <StatisticsCard title="المبالغ المسدّدة" value={money(t.paid)} icon={Banknote} />
      <StatisticsCard title="المبالغ المستردّة" value={money(t.refunded)} icon={Undo2} />
      <StatisticsCard title="غير المسدّد" value={money(t.outstanding)} icon={ReceiptText} />
    </div>
  )
}
export function Payments({ data }: { data: Region }) {
  const [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [kind, set] = useState('')
  const rows = movements(data.bills).filter(
    (r) =>
      (!kind || r.kind === kind) &&
      (!from || r.at.slice(0, 10) >= from) &&
      (!to || r.at.slice(0, 10) <= to),
  )
  return (
    <Card className="stack">
      <div className="filters">
        <Select label="نوع الحركة" value={kind} onChange={(e) => set(e.target.value)}>
          <option value="">كل الحركات</option>
          <option>سداد</option>
          <option>استرداد</option>
        </Select>
        <DatePicker
          label="من تاريخ"
          value={from}
          max={to}
          onChange={(e) => setFrom(e.target.value)}
        />
        <DatePicker
          label="إلى تاريخ"
          min={from}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>
      <strong>صافي الحركات المعروضة · {money(rows.reduce((v, r) => v + r.amount, 0))}</strong>
      <DataTable
        key={kind + from + to}
        columns={['التاريخ', 'النوع', 'الفاتورة', 'القيمة', 'المرجع']}
        rows={rows.map((r) => [
          date(r.at),
          r.kind,
          <Link className="text-link" to={'/accountant/invoices?id=' + r.bill.id}>
            فاتورة {r.bill.id}
          </Link>,
          money(r.amount),
          <small dir="auto">{r.reference}</small>,
        ])}
      />
    </Card>
  )
}
export function Reports({ data }: { data: Region }) {
  const [cycle, setCycle] = useState('')
  const bills = data.bills.filter((b) => !cycle || cycle === b.cycleId)
  const rows = data.cycles
    .filter((c) => !cycle || cycle === c.id)
    .map((c) => ({ id: c.id, ...totals(bills.filter((b) => b.cycleId === c.id)) }))
  const columns = ['الدورة', 'قيمة الفواتير', 'السداد', 'الاسترداد', 'الصافي', 'المتبقي']
  function download() {
    const csv = [
      columns,
      ...rows.map((r) => [r.id, r.issued, r.paid, r.refunded, r.net, r.outstanding]),
    ]
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              String(v)
                .replace(/^([=+@-])/, "'$1")
                .replaceAll('"', '""') +
              '"',
          )
          .join(','),
      )
      .join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'teyar-' + (cycle || 'cycles') + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <Card className="stack">
        <div className="between">
          <h2>تقرير {data.meters[0]?.area.name}</h2>
          <Button variant="secondary" onClick={download}>
            تنزيل CSV
          </Button>
        </div>
        <CycleFilter cycles={data.cycles} value={cycle} set={setCycle} />
        <p>
          تُنسب التسديدات والاستردادات إلى دورة الفاتورة الأصلية. تستثني الأرقام المسودات والفواتير
          قيد المراجعة. جميع القيم بالليرة السورية.
        </p>
      </Card>
      <MoneyStats bills={bills} />
      <Card>
        <DataTable
          columns={columns}
          rows={rows.map((r) => [
            r.id,
            ...[r.issued, r.paid, r.refunded, r.net, r.outstanding].map(money),
          ])}
        />
      </Card>
    </>
  )
}
