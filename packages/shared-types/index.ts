export type Role = 'ADMIN' | 'ACCOUNTANT' | 'SUBSCRIBER'
export interface Principal {
  id: number
  name: string
  role: Role
  areaId: number | null
}
export interface Tokens {
  accessToken: string
  refreshToken: string
}
export interface Health {
  database: 'connected'
}
export interface MeterSummary {
  number: string
  state: 'ONLINE' | 'OFFLINE'
  area: { name: string }
  readings: { measuredAt: string; kwh: string }[]
}
