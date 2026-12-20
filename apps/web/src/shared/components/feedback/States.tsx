import { AlertCircle, Inbox, LoaderCircle, WifiOff } from 'lucide-react'
import { Button } from '../ui/Button'
import type { ReactNode } from 'react'
export function LoadingSpinner() {
  return (
    <div className="state" role="status">
      <LoaderCircle className="spin" />
      جارٍ التحميل…
    </div>
  )
}
export function Skeleton() {
  return <div role="status" aria-label="جارٍ التحميل" className="skeleton" />
}
export function EmptyState({ text = 'لا توجد سجلات لعرضها' }: { text?: string }) {
  return (
    <div className="state">
      <Inbox />
      {text}
    </div>
  )
}
export function Alert({ children }: { children: ReactNode }) {
  return (
    <div className="notice" role="alert">
      <AlertCircle />
      {children}
    </div>
  )
}
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="state">
      <AlertCircle />
      تعذّر تحميل البيانات
      <Button variant="secondary" onClick={retry}>
        إعادة المحاولة
      </Button>
    </div>
  )
}
export function NetworkError() {
  return (
    <div className="state" role="alert">
      <WifiOff />
      انقطع الاتصال بالشبكة
    </div>
  )
}
export function Toast({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="tip">
      {children}
    </div>
  )
}
