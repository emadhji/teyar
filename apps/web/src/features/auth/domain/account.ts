import type { Principal, Role } from '@teyar/shared-types'
export type Credentials = { email: string; password: string }
export interface AccountRepository {
  current(): Promise<Principal | null>
  authenticate(credentials: Credentials): Promise<Principal>
  signOut(): Promise<void>
}
export const roleNames: Record<Role, string> = {
  ADMIN: 'مدير النظام',
  SUBSCRIBER: 'مشترك',
  ACCOUNTANT: 'موظف المحاسبة',
}
export const roleHome: Record<Role, string> = {
  ADMIN: '/admin',
  SUBSCRIBER: '/subscriber',
  ACCOUNTANT: '/accountant',
}
