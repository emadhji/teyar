import type { MeterSummary } from '@teyar/shared-types'

export const statuses = ['online', 'offline', 'waiting'] as const
export type MeterStatus = (typeof statuses)[number]
export const statusLabel = { online: 'متصل', offline: 'منقطع', waiting: 'بانتظار أول قراءة' }
export function meterStatus(meter: Pick<MeterSummary, 'readings' | 'state'>): MeterStatus {
  if (!meter.readings.length) return 'waiting'
  return meter.state === 'ONLINE' ? 'online' : 'offline'
}
