import type { Meter, Repair } from '@/shared/domain/billing'
export const steps = {
  record: 'تسجيل انقطاع الاتصال',
  start: 'بدء المعالجة',
  result: 'حفظ نتيجة الصيانة',
  restore: 'تأكيد استعادة الاتصال',
}
export function step(m: Meter, r?: Repair) {
  if (m.state === 'ONLINE') return 'record'
  if (!r?.repairStartedAt) return 'start'
  return r.repairResult ? 'restore' : 'result'
}
export function elapsed(r: Repair) {
  if (!r.outageAt) return 'وقت الانقطاع ومدته غير معروفين'
  const minutes = Math.floor(
    ((r.restoredAt ? Date.parse(r.restoredAt) : Date.now()) - Date.parse(r.outageAt)) / 60000,
  )
  return (
    'المدة منذ تسجيل الانقطاع · ' +
    (minutes < 1
      ? 'أقل من دقيقة'
      : Math.floor(minutes / 60) + ' ساعة و' + (minutes % 60) + ' دقيقة')
  )
}
