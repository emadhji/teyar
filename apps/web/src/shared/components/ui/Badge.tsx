import type { ReactNode } from 'react'
export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'positive' | 'negative' | 'warning' | 'neutral'
  children: ReactNode
}) {
  return <span className={'badge ' + tone}>{children}</span>
}
