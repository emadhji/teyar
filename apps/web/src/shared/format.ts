export const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 3 })
export const money = (n: number) => number(n) + ' ل.س'
export const date = (iso: string) =>
  new Date(iso).toLocaleDateString('ar-SY-u-nu-latn', { timeZone: 'UTC' })
