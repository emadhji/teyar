import type { Role } from '@teyar/shared-types'
import { LayoutDashboard, Gauge, ReceiptText, Users, Wallet } from 'lucide-react'
export function navigation(role: Role) {
  return [
    { slug: '', label: 'الرئيسية', icon: LayoutDashboard },
    { slug: 'meters', label: 'العدادات', icon: Gauge },
    { slug: 'invoices', label: 'الفواتير', icon: ReceiptText },
    ...(role === 'SUBSCRIBER' ? [{ slug: 'wallet', label: 'المحفظة', icon: Wallet }] : []),
    ...(role === 'ADMIN' ? [{ slug: 'users', label: 'المستخدمون', icon: Users }] : []),
  ]
}
