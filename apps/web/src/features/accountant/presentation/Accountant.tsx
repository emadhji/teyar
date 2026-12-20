import { Directory } from './Directory'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { Principal } from '@teyar/shared-types'
import { ClipboardCheck, MessageSquareText, ArrowLeft } from 'lucide-react'
import { Card } from '@/shared/components/ui/Card'
import { Skeleton, ErrorState } from '@/shared/components/feedback/States'
import { loadRegion } from '../infrastructure/region'
import { Invoices, InvoiceList } from './Invoices'
import { Meters } from './Meters'
import { Objections } from './Objections'
import { MoneyStats, Payments, Reports } from './Reports'
import '@/shared/design-system/portal.css'
import './accountant.css'
export default function Accountant({ user, page }: { user: Principal; page: string }) {
  const query = useQuery({
    queryKey: ['region', user.id, user.areaId],
    queryFn: () => loadRegion(true),
    refetchOnMount: 'always',
  })
  if (query.isError) return <ErrorState retry={query.refetch} />
  if (query.isPending) return <Skeleton />
  const data = query.data
  switch (page) {
    case 'subscribers':
      return <Directory data={data} />
    case 'meters':
      return <Meters data={data} />
    case 'invoices':
      return <Invoices data={data} />
    case 'objections':
      return <Objections data={data} />
    case 'payments':
      return <Payments data={data} />
    case 'reports':
      return <Reports data={data} />
  }
  const drafts = data.bills.filter((b) => b.status === 'DRAFT'),
    reviews = data.bills.filter((b) => b.status === 'REVIEW')
  const open = data.tickets.filter((t) => t.state === 'OPEN' || t.state === 'IN_PROGRESS')
  return (
    <>
      <div className="two-col">
        <Card className="balance">
          <div className="between">
            فواتير {data.regionName}
            <ClipboardCheck />
          </div>
          <h2>{drafts.length} بانتظار الاعتماد</h2>
          <div className="between">
            <Link className="review-link" to="/accountant/invoices?status=REVIEW">
              {reviews.length} للمراجعة
            </Link>
            <Link className="btn primary" to="/accountant/invoices?status=DRAFT">
              المسودات <ArrowLeft size={17} />
            </Link>
          </div>
        </Card>
        <Card className="balance light">
          <div className="between">
            طلبات المشتركين
            <MessageSquareText />
          </div>
          <h2>{open.length} اعتراض مفتوح</h2>
          <div className="between">
            <span>{open.filter((t) => t.state === 'IN_PROGRESS').length} قيد المعالجة</span>
            <Link className="btn secondary" to="/accountant/objections">
              الاعتراضات
            </Link>
          </div>
        </Card>
      </div>
      <MoneyStats bills={data.bills} />
      <Card>
        <div className="between">
          <h2>فواتير تحتاج إجراءً</h2>
          <Link className="text-link" to="/accountant/invoices">
            كل الفواتير
          </Link>
        </div>
        <InvoiceList rows={[...reviews, ...drafts]} />
      </Card>
    </>
  )
}
