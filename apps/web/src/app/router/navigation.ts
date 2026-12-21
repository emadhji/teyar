import type { Role } from '@teyar/shared-types'
import {
  LayoutDashboard,
  Gauge,
  ReceiptText,
  Users,
  Wallet,
  ChartSpline,
  CreditCard,
  MessageSquareText,
  PlugZap,
  Wrench,
  Bell,
  UserRound,
  Settings,
} from 'lucide-react'
const home = { slug: '', label: 'الرئيسية', icon: LayoutDashboard }
export function navigation(role: Role) {
  if (role === 'SUBSCRIBER')
    return [
      home,
      { slug: 'meters', label: 'عداداتي', icon: Gauge },
      { slug: 'links', label: 'ربط عداد', icon: PlugZap },
      { slug: 'consumption', label: 'الاستهلاك', icon: ChartSpline },
      { slug: 'invoices', label: 'فواتيري', icon: ReceiptText },
      { slug: 'wallet', label: 'المحفظة', icon: Wallet },
      { slug: 'payments', label: 'المدفوعات', icon: CreditCard },
      { slug: 'objections', label: 'الاعتراضات', icon: MessageSquareText },
      { slug: 'faults', label: 'بلاغات الأعطال', icon: PlugZap },
      { slug: 'notifications', label: 'الإشعارات', icon: Bell },
      { slug: 'profile', label: 'الملف الشخصي', icon: UserRound },
      { slug: 'settings', label: 'الإعدادات', icon: Settings },
    ]
  if (role === 'ACCOUNTANT')
    return [
      home,
      { slug: 'meters', label: 'العدادات والقراءات', icon: Gauge },
      { slug: 'subscribers', label: 'المشتركون', icon: Users },
      { slug: 'invoices', label: 'الفواتير', icon: ReceiptText },
      { slug: 'objections', label: 'الاعتراضات', icon: MessageSquareText },
      { slug: 'payments', label: 'السداد والاسترداد', icon: CreditCard },
      { slug: 'reports', label: 'التقارير المالية', icon: ChartSpline },
    ]
  return [
    home,
    { slug: 'requests', label: 'مركز الطلبات', icon: MessageSquareText },
    { slug: 'unlinks', label: 'فك الارتباط', icon: PlugZap },
    { slug: 'users', label: 'المستخدمون', icon: Users },
    { slug: 'areas', label: 'المناطق والمحاسبون', icon: UserRound },
    { slug: 'links', label: 'طلبات ربط العدادات', icon: PlugZap },
    { slug: 'subscribers', label: 'المشتركون', icon: Users },
    { slug: 'meters', label: 'العدادات', icon: Gauge },
    { slug: 'maintenance', label: 'صيانة العدادات', icon: Wrench },
    { slug: 'tariffs', label: 'التعرفات', icon: Wallet },
    { slug: 'cycles', label: 'دورات الفوترة', icon: ChartSpline },
    { slug: 'invoices', label: 'الفواتير', icon: ReceiptText },
    { slug: 'faults', label: 'بلاغات الأعطال', icon: PlugZap },
    { slug: 'reports', label: 'تقارير المناطق', icon: ChartSpline },
    { slug: 'audit', label: 'سجل التدقيق', icon: ReceiptText },
    { slug: 'settings', label: 'إعدادات النظام', icon: Settings },
  ]
}
