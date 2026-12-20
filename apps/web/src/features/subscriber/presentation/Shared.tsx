import type { ReactNode } from 'react'
import { ErrorState, Skeleton, Alert } from '@/shared/components/feedback/States'
import { explain } from '../infrastructure/portal'
import type { UseQueryResult } from '@tanstack/react-query'
export function Result<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
}) {
  if (query.isError) return <ErrorState retry={query.refetch} />
  if (query.isPending) return <Skeleton />
  return <>{children(query.data)}</>
}
export function Feedback({
  action,
  success,
}: {
  action: { error: unknown; isSuccess: boolean }
  success?: string
}) {
  if (action.error) return <Alert>{explain(action.error)}</Alert>
  if (action.isSuccess && success)
    return (
      <strong role="status" className="positive">
        {success}
      </strong>
    )
  return null
}
export function Detail({ title, value }: { title: string; value: ReactNode }) {
  return (
    <div className="between detail">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  )
}
