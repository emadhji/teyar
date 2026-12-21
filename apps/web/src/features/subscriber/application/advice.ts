import type { Energy } from './energy'
export function advice({ days, current, estimate, change }: Energy) {
  if (!current || estimate?.state !== 'COMPLETE' || change === null) return null
  const valid = days.filter(
    (d) => d.date >= current.startsAt.slice(0, 10) && d.date < current.endsAt.slice(0, 10),
  )
  const duration = (Date.parse(current.endsAt) - Date.parse(current.startsAt)) / 86400000
  if (!valid.length || valid.length !== duration) return null
  const peak = valid.reduce((a, b) => (a.kwh > b.kwh ? a : b))
  const average = Number(estimate.kwh) / duration
  if (!average || !Number.isFinite(average)) return null
  return {
    average,
    peak,
    text:
      change > 0
        ? 'زاد استهلاكك ' +
          change +
          '٪ عن الدورة السابقة. راجع تشغيل أجهزة التدفئة والتبريد في أيام الذروة واضبط ميزانية للدورة التالية.'
        : change < 0
          ? 'انخفض استهلاكك ' +
            Math.abs(change) +
            '٪ عن الدورة السابقة. تابع استهلاكك اليومي للمحافظة على هذا الانخفاض.'
          : 'استهلاكك مماثل للدورة السابقة. راقب الأيام التي يتجاوز فيها الاستهلاك متوسطك اليومي.',
  }
}
