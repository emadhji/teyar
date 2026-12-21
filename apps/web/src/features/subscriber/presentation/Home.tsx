import { Link } from 'react-router-dom'
import { ArrowLeft, Wallet, Plus, FileText, PlugZap, ChartSpline } from 'lucide-react'
import { money, date } from '@/shared/format'
import { Card } from '@/shared/components/ui/Card'
import { Result } from './Shared'
import { Welcome } from '@/features/onboarding/presentation/Links'
import { useMeters, useBills, useWallet } from './usePortal'
import { EnergyPanel } from './energy/EnergyPanel'
import { BillList } from './billing/Invoices'
export function Home() {
  const query = useMeters()
  return (
    <Result query={query}>
      {(rows) =>
        !rows.length ? (
          <Welcome />
        ) : rows.some((m) => m.readings.length) ? (
          <HomeContent />
        ) : (
          <Card className="stack">
            <h2>تم ربط عدادك بنجاح</h2>
            <p>بانتظار أول قراءة إلكترونية. لا حاجة إلى طلب ربط جديد.</p>
            {rows.map((m) => (
              <Link
                className="text-link"
                key={m.number}
                to={'/subscriber/meters?meter=' + m.number}
              >
                عداد {m.number} · {m.area.name}
              </Link>
            ))}
          </Card>
        )
      }
    </Result>
  )
}
function HomeContent() {
  const bills = useBills(),
    wallet = useWallet()
  return (
    <>
      <div className="two-col">
        <Result query={bills}>
          {(list) => {
            const due = list
              .filter((b) => !b.payment)
              .sort((a, b) => a.cycle.dueAt.localeCompare(b.cycle.dueAt))
            return (
              <Card className="balance">
                <div className="between">
                  إجمالي المستحقات
                  <FileText />
                </div>
                <h2>{money(due.reduce((n, b) => n + b.total, 0))}</h2>
                <div className="between">
                  <span>
                    {due.length ? 'أقدم استحقاق ' + date(due[0].cycle.dueAt) : 'لا توجد مستحقات'}
                  </span>
                  <Link className="btn primary" to="/subscriber/invoices">
                    فواتيري
                    <ArrowLeft size={17} />
                  </Link>
                </div>
              </Card>
            )
          }}
        </Result>
        <Result query={wallet}>
          {(w) => (
            <Card className="balance light">
              <div className="between">
                رصيد المحفظة
                <Wallet />
              </div>
              <h2>{money(w.balance)}</h2>
              <div className="between">
                <Link className="text-link" to="/subscriber/payments">
                  سجل المدفوعات
                </Link>
                <Link className="btn secondary" to="/subscriber/wallet?topup=1">
                  <Plus size={18} />
                  شحن المحفظة
                </Link>
              </div>
            </Card>
          )}
        </Result>
      </div>
      <div className="actions">
        <Link className="btn secondary" to="/subscriber/meters">
          <ChartSpline size={18} />
          ضبط الميزانية
        </Link>
        <Link className="btn secondary" to="/subscriber/faults">
          <PlugZap size={18} />
          بلاغ عطل
        </Link>
      </div>
      <EnergyPanel page="" initial="" />
      <Card>
        <div className="between">
          <h2>أحدث الفواتير</h2>
          <Link to="/subscriber/invoices" className="text-link">
            عرض الكل
          </Link>
        </div>
        <Result query={bills}>{(list) => <BillList bills={list.slice(0, 3)} />}</Result>
      </Card>
    </>
  )
}
