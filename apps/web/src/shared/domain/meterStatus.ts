import type { MeterSummary } from '@teyar/shared-types'

export const statuses = ['online', 'offline', 'waiting', 'available'] as const
export type MeterStatus = (typeof statuses)[number]
export const statusLabel = {
  online: 'متصل',
  offline: 'منقطع',
  waiting: 'بانتظار أول قراءة',
  available: 'متاح للربط',
}
export function meterStatus(
  meter: Pick<MeterSummary, 'readings' | 'state'> & { subscriberId?: number | null },
): MeterStatus {
  if (meter.subscriberId === null) return 'available'
  if (!meter.readings.length) return 'waiting'
  return meter.state === 'ONLINE' ? 'online' : 'offline'
}
