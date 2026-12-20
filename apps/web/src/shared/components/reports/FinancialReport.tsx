import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, ChartNoAxesColumn } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { DataTable } from '../tables/DataTable'
import { money, date } from '@/shared/format'
import { EmptyState } from '../feedback/States'
const metrics = { issued: 'قيمة الفواتير', net: 'صافي التحصيل', outstanding: 'غير المسدّد' }
type Row = {
  label: string
  issued: number
  net: number
  outstanding: number
  paid: number
  refunded: number
}
type Props = {
  title: string
  scope: string
  rows: Row[]
  columns: string[]
  values: (string | number)[][]
  printable?: boolean
}
export function FinancialReport({ title, scope, rows, columns, values, printable = true }: Props) {
  const [metric, set] = useState<keyof typeof metrics>('issued')
  const max = Math.max(1, ...rows.map((r) => r[metric]))
  const total = rows.reduce((v, r) => v + r[metric], 0)
  return (
    <>
      <Card className="stack">
        <div className="between">
          <h2 className="report-title">
            <ChartNoAxesColumn size={21} />
            {title}
          </h2>
          {printable && (
            <Button
              variant="secondary"
              size="compact"
              disabled={!rows.length}
              onClick={() => window.print()}
            >
              <Printer size={16} />
              طباعة التقرير
            </Button>
          )}
        </div>
        <div className="between">
          <div className="segments" role="group" aria-label="مؤشر المقارنة">
            {(Object.keys(metrics) as (keyof typeof metrics)[]).map((k) => (
              <button key={k} aria-pressed={metric === k} onClick={() => set(k)}>
                {metrics[k]}
              </button>
            ))}
          </div>
          <strong>{money(total)}</strong>
        </div>
        {rows.length ? (
          <div className="bar-list">
            {rows.map((r) => (
              <div className="bar-row" key={r.label}>
                <bdi>{r.label}</bdi>
                <div aria-hidden className="track">
                  <div style={{ width: (100 * r[metric]) / max + '%' }} />
                </div>
                <b>{money(r[metric])}</b>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </Card>
      <Card className="stack">
        <div className="between">
          <h2>تفاصيل المبالغ</h2>
          <small>{scope}</small>
        </div>
        <DataTable columns={columns} rows={values} />
      </Card>
      {printable &&
        createPortal(
          <article className="report-sheet" dir="rtl">
            <header>
              <strong>تيّار</strong>
              <span>تقرير مالي · {date(new Date().toISOString())}</span>
            </header>
            <h1>{title}</h1>
            <p>{scope} · المبالغ بالليرة السورية</p>
            <table>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {values.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="summary">
              {Object.entries(metrics).map(([k, label]) => (
                <div key={k}>
                  {label}
                  <strong>
                    {money(rows.reduce((v, r) => v + r[k as keyof typeof metrics], 0))}
                  </strong>
                </div>
              ))}
            </div>
            <p>
              يخصم صافي التحصيل الاستردادات من السداد. لا تشمل الأرقام المسودات أو الفواتير قيد
              المراجعة.
            </p>
          </article>,
          document.body,
        )}
    </>
  )
}
