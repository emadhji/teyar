import { it, expect } from 'vitest'
import { meterStatus } from './meterStatus'
it('distinguishes meters awaiting their first reading from interrupted connections', () => {
  const readings = [{ measuredAt: '2026-01-01', kwh: '0' }]
  expect(meterStatus({ state: 'OFFLINE', readings: [] })).toBe('waiting')
  expect(meterStatus({ state: 'ONLINE', readings: [] })).toBe('waiting')
  expect(meterStatus({ state: 'OFFLINE', readings })).toBe('offline')
  expect(meterStatus({ state: 'ONLINE', readings })).toBe('online')
})
