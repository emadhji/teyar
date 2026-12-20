import type { Principal } from '@teyar/shared-types'
import { ErrorState, Skeleton } from '@/shared/components/feedback/States'
import { Card } from '@/shared/components/ui/Card'
import { DataTable } from '@/shared/components/tables/DataTable'
import { roleNames } from '@/features/auth/domain/account'
import { useOverview, useAccounts } from './useOverview'
import { OverviewPage } from './OverviewPage'
import { RecordsPage } from './RecordsPage'
export function Dashboard({ user, page }: { user: Principal; page: string }) {
  const data = useOverview(user)
  const accounts = useAccounts(user, page === 'users')
  if (page === 'users') {
    if (accounts.isError) return <ErrorState retry={accounts.refetch} />
    if (!accounts.data) return <Skeleton />
    return (
      <Card>
        <DataTable
          columns={['الاسم', 'البريد', 'الدور', 'الحالة']}
          rows={accounts.data.map((u) => [
            u.name,
            u.email,
            roleNames[u.role],
            u.active ? 'نشط' : 'معطّل',
          ])}
        />
      </Card>
    )
  }
  if (data.isError) return <ErrorState retry={data.refetch} />
  if (!data.data) return <Skeleton />
  return page ? (
    <RecordsPage key={page} page={page} data={data.data} />
  ) : (
    <OverviewPage data={data.data} />
  )
}
