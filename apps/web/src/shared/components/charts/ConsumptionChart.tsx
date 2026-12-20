import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '../feedback/States'
import { useId } from 'react'
export function ConsumptionChart({ data }: { data: { cycle: string; kwh: number }[] }) {
  const gradient = useId()
  if (!data.length) return <EmptyState />
  return (
    <div dir="ltr" className="chart">
      <ResponsiveContainer width="100%" height={236}>
        <AreaChart data={data} margin={{ top: 10, left: -12, right: 18, bottom: 0 }}>
          <defs>
            <linearGradient id={gradient} x2="0" y2="1">
              <stop stopColor="var(--yellow)" stopOpacity={0.56} />
              <stop offset="1" stopColor="var(--yellow)" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 5" />
          <XAxis
            dataKey="cycle"
            tickFormatter={(v) =>
              String(v).length === 7 ? String(v).slice(2).replace('-', '/') : String(v)
            }
            tickMargin={8}
            tickLine={false}
            axisLine={false}
            minTickGap={5}
          />
          <YAxis width={64} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              background: 'var(--paper)',
              borderColor: 'var(--line)',
              borderRadius: 12,
            }}
            itemStyle={{ color: 'var(--ink)' }}
          />
          <Area
            type="linear"
            dataKey="kwh"
            name="ك.و.س"
            stroke="var(--chart)"
            strokeWidth={3}
            fill={'url(#' + gradient + ')'}
            dot={{ r: 4, fill: 'var(--yellow)' }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
