import { api, http } from '@/shared/infrastructure/api'
import type { Region, Decision } from '../domain/models'
const resource = async <K extends keyof Region>(url: string) =>
  (await http.get<Region[K]>(url)).data
export async function loadRegion(): Promise<Region> {
  const [bills, meters, subscribers, tickets, cycles] = await Promise.all([
    resource<'bills'>('/invoices'),
    resource<'meters'>('/meters'),
    resource<'subscribers'>('/subscribers'),
    resource<'tickets'>('/objections'),
    resource<'cycles'>('/cycles'),
  ])
  return { bills, meters, subscribers, tickets, cycles }
}
export const staff = {
  approve: api.approve,
  readings: api.readings,
  review: (id: number, note: string) => http.post('/invoices/' + id + '/review', { note }),
  start: (id: number) => http.post('/objections/' + id + '/start'),
  decide: (id: number, action: Decision, reason: string, password: string) =>
    http.post('/objections/' + id + '/decide', { action, reason, password }),
}
