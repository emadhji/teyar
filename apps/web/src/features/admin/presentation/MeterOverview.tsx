import { Link } from 'react-router-dom'
import { PlugZap, Wifi, WifiOff, Clock3, ArrowLeft } from 'lucide-react'
import { Card } from '@/shared/components/ui/Card'
import { meterStatus, statuses, statusLabel } from '@/shared/domain/meterStatus'
import type { Data } from '../domain/models'

const icons = { online: Wifi, offline: WifiOff, waiting: Clock3, available: PlugZap }
const tones = { online: 'positive', offline: 'negative', waiting: 'warning', available: 'positive' }
export function MeterOverview({ meters }: { meters: Data['meters'] }) {
  const counts = { online: 0, offline: 0, waiting: 0, available: 0 }
  for (const meter of meters) counts[meterStatus(meter)]++
  return (
    <Card className="stack">
      <div className="between">
        <h2>حالة العدادات</h2>
        <Link className="text-link" to="/admin/meters">
          عرض الكل ({meters.length})
        </Link>
      </div>
      <div className="stats">
        {statuses.map((status) => {
          const Icon = icons[status]
          return (
            <Link key={status} className="meter-status-link" to={'/admin/meters?status=' + status}>
              <Icon className={tones[status]} size={21} aria-hidden="true" />
              <span>{statusLabel[status]}</span>
              <strong>{counts[status]}</strong>
              <ArrowLeft size={17} aria-hidden="true" />
            </Link>
          )
        })}
      </div>
    </Card>
  )
}
