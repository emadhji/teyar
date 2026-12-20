import { useQuery } from '@tanstack/react-query'
import { api, useSession } from '@/services/api'
export function useMeters() {
  const enabled = useSession((s) => Boolean(s.tokens))
  return useQuery({ queryKey: ['meters'], queryFn: api.meters, enabled })
}
