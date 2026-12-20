import { api, http } from '@/shared/infrastructure/api'
import type { Region, Decision } from '../domain/models'
const resource = async <K extends keyof Region>(url: string) =>
  (await http.get<Region[K]>(url)).data
export async function loadRegion(includeArea = false): Promise<Region> {
  const [bills, meters, subscribers, tickets, cycles, areas] = await Promise.all([
    resource<'bills'>('/invoices'),
    resource<'meters'>('/meters'),
    resource<'subscribers'>('/subscribers'),
    resource<'tickets'>('/objections'),
    resource<'cycles'>('/cycles'),
    includeArea ? http.get<{ name: string }[]>('/areas') : undefined,
  ])
  return { regionName: areas?.data[0]?.name, bills, meters, subscribers, tickets, cycles }
}
export const staff = {
  approve: api.approve,
  readings: api.readings,
  review: (id: number, note: string) => http.post('/invoices/' + id + '/review', { note }),
  start: (id: number) => http.post('/objections/' + id + '/start'),
  decide: (id: number, action: Decision, reason: string, password: string) =>
    http.post('/objections/' + id + '/decide', { action, reason, password }),
}
