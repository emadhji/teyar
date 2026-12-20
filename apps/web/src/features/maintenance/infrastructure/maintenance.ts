import { http } from '@/shared/infrastructure/api'
import type { steps } from '../application/repair'
export const updateRepair = (
  meter: string,
  action: keyof typeof steps,
  faultId: number,
  note: string,
) => http.post('/admin/meters/' + meter + '/maintenance', { action, faultId, note })
