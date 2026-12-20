import {
  Area,
  ComposedChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '../feedback/States'
import { number } from '@/shared/format'
import { useId, useState } from 'react'
export function ConsumptionChart({ data }: { data: { cycle: string; kwh: number }[] }) {
  const [bars, set] = useState(false)
  const gradient = useId()
  if (!data.length) return <EmptyState />
  const peak = data.reduce((a, b) => (a.kwh >= b.kwh ? a : b))
  const average = data.reduce((n, r) => n + r.kwh, 0) / data.length
  return (
    <>
      <div className="between">
        <div role="group" aria-label="نوع الرسم" className="segments">
          <button aria-pressed={!bars} onClick={() => set(false)}>
            خطي
          </button>
          <button aria-pressed={bars} onClick={() => set(true)}>
            أعمدة
          </button>
        </div>
        <small>
          المتوسط <b>{number(average)}</b> · أعلى استهلاك <b>{number(peak.kwh)}</b> في{' '}
          <bdi>{peak.cycle}</bdi>
        </small>
      </div>
      <div dir="ltr" className="chart">
        <ResponsiveContainer width="100%" height={236}>
          <ComposedChart data={data} margin={{ top: 10, left: -12, right: 18, bottom: 0 }}>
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
                String(v).length === 10
                  ? String(v).slice(5).replace('-', '/')
                  : String(v).length === 7
                    ? String(v).slice(2).replace('-', '/')
                    : String(v)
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
            {bars ? (
              <Bar
                dataKey="kwh"
                name="ك.و.س"
                fill="var(--chart)"
                maxBarSize={38}
                radius={[5, 5, 0, 0]}
                isAnimationActive={false}
              />
            ) : (
              <Area
                type="linear"
                dataKey="kwh"
                name="ك.و.س"
                stroke="var(--chart)"
                strokeWidth={3}
                fill={'url(#' + gradient + ')'}
                dot={data.length > 31 ? false : { r: 4, fill: 'var(--yellow)' }}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}
