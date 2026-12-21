import type { Principal } from '@teyar/shared-types'
import type { Ticket } from '@/shared/domain/billing'
import type { Region } from '@/features/accountant/domain/models'
export type Data = Region & {
  recentRegistrations?: number
  users: (Principal & { email: string; active: boolean })[]
  areas: { id: number; name: string }[]
  tariffs: { id: number; name: string; code: string; tiers: { fromKwh: number; price: number }[] }[]
  faults: Ticket[]
  logs: { actorId: number; action: string; target: string; createdAt: string }[]
  settings: { reviewPercent: number; notice: string }
}
