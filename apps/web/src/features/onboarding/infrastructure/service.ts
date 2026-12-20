import { http } from '@/shared/infrastructure/api'
import type { Area, Customer, LinkRequest } from '../domain/models'
export const onboarding = {
  areas: async () => (await http.get<Area[]>('/auth/areas')).data,
  register: (details: object) => http.post('/auth/register', details),
  requests: async () => (await http.get<LinkRequest[]>('/meter-links')).data,
  submit: (meterNo: string) => http.post('/meter-links', { meterNo }),
  decide: (id: number, input: { areaId: number; tariffId: number } | { reason: string }) =>
    http.post('/meter-links/' + id + ('/' + ('reason' in input ? 'reject' : 'approve')), input),
  customer: async (id: number) => (await http.get<Customer>('/customers/' + id)).data,
}
