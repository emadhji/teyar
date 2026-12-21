import { Link } from 'react-router-dom'
import { Card } from '@/shared/components/ui/Card'
import { useUnlinks } from '@/features/onboarding/presentation/Unlink'
import { useRequests } from '@/features/onboarding/presentation/Links'
import { meterStatus } from '@/shared/domain/meterStatus'
import { number } from '@/shared/format'
import type { Data } from '../domain/models'
export function RequestCenter({ data: d }: { data: Data }) {
  const links = useRequests(),
    unlinks = useUnlinks()
  const items = [
    ['links', 'طلبات الربط', links.data?.filter((r) => r.state === 'PENDING').length],
    ['unlinks', 'فك الارتباط', unlinks.data?.filter((r) => r.state === 'PENDING').length],
    [
      'faults?open=1',
      'البلاغات المفتوحة',
      d.faults.filter((f) => ['OPEN', 'IN_PROGRESS'].includes(f.state)).length,
    ],
    [
      'meters?status=offline',
      'العدادات المنقطعة',
      d.meters.filter((m) => meterStatus(m) === 'offline').length,
    ],
    [
      'meters?status=available',
      'متاحة للربط',
      d.meters.filter((m) => m.subscriberId === null).length,
    ],
    [
      'subscribers?empty=1',
      'مشتركون بلا عدادات',
      d.subscribers.filter((s) => !d.meters.some((m) => m.subscriberId === s.id)).length,
    ],
  ] as const
  const repairs = d.faults.filter((f) => f.restoredAt && f.repairStartedAt)
  const minutes =
    repairs.reduce((n, f) => n + Date.parse(f.restoredAt!) - Date.parse(f.repairStartedAt!), 0) /
    60000
  const top = d.areas
    .map((a) => ({
      name: a.name,
      kwh: d.bills
        .filter((b) => d.meters.some((m) => m.area.name === a.name && m.number === b.meterNo))
        .reduce((n, b) => n + Number(b.kwh), 0),
    }))
    .sort((a, b) => b.kwh - a.kwh)[0]
  return (
    <>
      <Card className="stack">
        <h2>طلبات تحتاج إلى متابعة</h2>
        <div className="filters">
          {items.map(([path, label, n]) => (
            <Link className="meter-status-link" key={path} to={'/admin/' + path}>
              {label}
              <strong>{n ?? '—'}</strong>
            </Link>
          ))}
        </div>
      </Card>
      <Card className="stack">
        <h2>مؤشرات الخدمة</h2>
        <p>العدادات المرتبطة · {d.meters.filter((m) => m.subscriberId !== null).length}</p>
        <p>التسجيل الذاتي خلال آخر 30 يوماً · {d.recentRegistrations}</p>
        <p>
          أعلى استهلاك مسجّل في الفواتير والمسودات ·{' '}
          {top?.kwh ? top.name + ' · ' + number(top.kwh) + ' ك.و.س' : 'لا تتوفر بيانات'}
        </p>
        <p>
          متوسط زمن الإصلاح من بدء المعالجة ·{' '}
          {repairs.length ? number(minutes / repairs.length) + ' دقيقة' : 'لا توجد عمليات مكتملة'}
        </p>
      </Card>
    </>
  )
}
