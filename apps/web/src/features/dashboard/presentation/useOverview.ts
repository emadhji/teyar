import { useQuery } from '@tanstack/react-query'
import type { Principal } from '@teyar/shared-types'
import { repository } from '../infrastructure/repository'
import { loadOverview } from '../application/loadOverview'
export function useOverview(user: Principal) {
  return useQuery({
    queryKey: ['overview', user.id, user.role, user.areaId],
    queryFn: () => loadOverview(repository, user.role),
  })
}
export function useNotifications(user: Principal) {
  return useQuery({ queryKey: ['notifications', user.id], queryFn: repository.notifications })
}
export function useAccounts(user: Principal, enabled: boolean) {
  return useQuery({
    queryKey: ['accounts', user.id],
    queryFn: repository.users,
    enabled: enabled && user.role === 'ADMIN',
  })
}
