import { Gauge, Wallet, ReceiptText, Files, Radio, ClipboardCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { money, number } from '@/shared/format'
import { StatisticsCard } from '@/shared/components/ui/StatisticsCard'
import { ConsumptionChart } from '@/shared/components/charts/ConsumptionChart'
import { InvoiceTable } from './InvoiceTable'
import type { Overview } from '../application/loadOverview'
export function OverviewPage({ data }: { data: Overview }) {
  const { meters, series, wallet, invoices, pending, outstanding } = data
  return (
    <>
      <div className="stats">
        <StatisticsCard title="إجمالي المستحقات" value={money(outstanding)} icon={ReceiptText} />
        {wallet ? (
          <StatisticsCard title="رصيد المحفظة" value={money(wallet.balance)} icon={Wallet} />
        ) : (
          <StatisticsCard title="بانتظار الاعتماد" value={number(pending)} icon={ClipboardCheck} />
        )}
        <StatisticsCard
          title={wallet ? 'عدد الفواتير' : 'العدادات المتصلة'}
          value={
            wallet
              ? number(invoices.length)
              : number(meters.filter((m) => m.state === 'ONLINE').length)
          }
          icon={wallet ? Files : Radio}
        />
        <StatisticsCard title="إجمالي العدادات" value={number(meters.length)} icon={Gauge} />
      </div>
      <Card>
        <div className="between">
          <h2>استهلاك الكهرباء</h2>
          <small>حسب دورات الفوترة · ك.و.س</small>
        </div>
        <ConsumptionChart data={series} />
      </Card>
      <Card>
        <div className="between">
          <h2>أحدث الفواتير</h2>
          <Link className="text-link" to="invoices">
            عرض الكل
          </Link>
        </div>
        <InvoiceTable invoices={invoices.slice(0, 4)} />
      </Card>
    </>
  )
}
