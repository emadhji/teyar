import { RequestCenter } from './RequestCenter'
import { ReleaseDesk } from '@/features/onboarding/presentation/Unlink'
import { Maintenance } from '@/features/maintenance/presentation/Maintenance'
import { ReviewLinks } from '@/features/onboarding/presentation/ReviewLinks'
import { useQuery } from '@tanstack/react-query'
import type { Principal } from '@teyar/shared-types'
import { Skeleton, ErrorState } from '@/shared/components/feedback/States'
import { Invoices } from '@/features/accountant/presentation/Invoices'
import { loadAdmin } from '../infrastructure/admin'
import { Accounts, Areas } from './Accounts'
import { Registry, Tariffs, Cycles } from './Billing'
import { Faults, Overview, Audit, Settings } from './Operations'
import '@/shared/design-system/portal.css'
export default function Admin({ page, user }: { page: string; user: Principal }) {
  const query = useQuery({
    queryKey: ['region', 'admin', user.id],
    queryFn: loadAdmin,
    refetchOnMount: 'always',
  })
  if (query.isError) return <ErrorState retry={query.refetch} />
  if (query.isPending) return <Skeleton />
  const data = query.data
  switch (page) {
    case 'requests':
      return <RequestCenter data={data} />
    case 'unlinks':
      return <ReleaseDesk />
    case 'links':
      return <ReviewLinks data={data} />
    case 'users':
    case 'subscribers':
      return <Accounts data={data} self={user.id} sub={page === 'subscribers'} />
    case 'maintenance':
      return <Maintenance data={data} />
    case 'areas':
      return <Areas data={data} />
    case 'meters':
      return <Registry data={data} />
    case 'tariffs':
      return <Tariffs data={data} />
    case 'cycles':
      return <Cycles data={data} />
    case 'invoices':
      return <Invoices data={data} />
    case 'faults':
      return <Faults data={data} />
    case 'audit':
      return <Audit data={data} />
    case 'settings':
      return <Settings data={data} />
    default:
      return <Overview data={data} home={!page} />
  }
}
