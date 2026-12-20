import type { LucideIcon } from 'lucide-react'
import { Card } from './Card'
export function StatisticsCard({
  title,
  value,
  icon: Icon,
}: {
  title: string
  value: string
  icon: LucideIcon
}) {
  return (
    <Card className="stat">
      <div className="between">
        {title}
        <Icon size={22} />
      </div>
      <strong>{value}</strong>
    </Card>
  )
}
