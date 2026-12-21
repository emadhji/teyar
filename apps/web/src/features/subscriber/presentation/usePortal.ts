import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/app/providers/session'
import { portal, source } from '../infrastructure/portal'
import { energy } from '../application/energy'
export function useResource<T>(name: string, queryFn: () => Promise<T>, enabled = true) {
  const user = useSession().data
  return useQuery({
    queryKey: ['subscriber', user?.id, name],
    queryFn,
    refetchOnMount: name === 'meters' ? 'always' : true,
    refetchInterval: name === 'meters' ? 20000 : false,
    refetchOnWindowFocus: name === 'meters' ? 'always' : true,
    enabled: enabled && !!user,
  })
}
export function useEnergy(meter: string) {
  return useResource('energy:' + meter, () => energy(source, meter), !!meter)
}
export function useAction<T>(run: () => Promise<T>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: run,
    retry: false,
    onSuccess: async () => {
      await Promise.all(
        ['subscriber', 'customer', 'notifications', 'overview'].map((key) =>
          client.invalidateQueries({ queryKey: [key] }),
        ),
      )
    },
  })
}
export function useBills() {
  return useResource('bills', portal.bills)
}
export function useWallet() {
  return useResource('wallet', portal.wallet)
}
export function useMeters() {
  return useResource('meters', portal.meters)
}
