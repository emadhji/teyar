import { http } from '@/shared/infrastructure/api'
import { loadRegion } from '@/features/accountant/infrastructure/region'
import type { Data } from '../domain/models'
const get = async <K extends keyof Data>(path: string) => (await http.get<Data[K]>('/' + path)).data
export async function loadAdmin(): Promise<Data> {
  const [region, users, areas, tariffs, faults, logs, settings, recentRegistrations] =
    await Promise.all([
      loadRegion(),
      get<'users'>('users'),
      get<'areas'>('areas'),
      get<'tariffs'>('tariffs'),
      get<'faults'>('faults'),
      get<'logs'>('audit-logs'),
      get<'settings'>('admin/settings'),
      get<'recentRegistrations'>('admin/registrations'),
    ])
  return { ...region, users, areas, tariffs, faults, logs, settings, recentRegistrations }
}
export async function save(path: string, form: FormData) {
  const body: Record<string, string | number> = {}
  for (const [key, value] of form.entries())
    body[key] =
      ['id', 'areaId', 'subscriberId', 'tariffId', 'reviewPercent'].includes(key) &&
      path !== 'cycles'
        ? Number(value)
        : String(value)
  return (await http.post<{ created?: number; skipped?: number }>('/admin/' + path, body)).data
}
export const updatePrices = (
  id: number,
  body: { previous: number[]; prices: number[]; meters: string[]; password: string },
) => http.post('/admin/tariffs/' + id + '/prices', body)
