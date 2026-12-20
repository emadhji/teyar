import { QueryClient, useQuery, useMutation } from '@tanstack/react-query'
import type { Principal } from '@teyar/shared-types'
import { accounts } from '@/features/auth/infrastructure/accountRepository'
import { signIn } from '@/features/auth/application/signIn'
import type { Credentials } from '@/features/auth/domain/account'
import { http } from '@/shared/infrastructure/api'

export const queries = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 15000 } },
})
const key = ['session']
function setUser(user: Principal | null) {
  queries.removeQueries({ predicate: (q) => q.queryKey[0] !== 'session' })
  queries.setQueryData(key, user)
}
export function useSession() {
  return useQuery({
    queryKey: key,
    queryFn: accounts.current,
    retry: 4,
    retryDelay: 2000,
    refetchOnWindowFocus: 'always',
  })
}
export function useSignIn() {
  return useMutation({
    mutationFn: (credentials: Credentials) => signIn(accounts, credentials),
    onSuccess: setUser,
  })
}
export function useLogout() {
  return useMutation({ mutationFn: accounts.signOut, onSuccess: () => setUser(null) })
}
http.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) setUser(null)
  return Promise.reject(error)
})
