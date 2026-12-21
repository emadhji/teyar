import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronDown, Menu, LogOut } from 'lucide-react'
import { motion } from 'motion/react'
import type { Principal } from '@teyar/shared-types'
import { useQuery } from '@tanstack/react-query'
import { http } from '@/shared/infrastructure/api'
import { Brand } from '@/shared/components/ui/Brand'
import { Avatar } from '@/shared/components/ui/Avatar'
import { Drawer } from '@/shared/components/ui/Drawer'
import { portal } from '@/features/subscriber/infrastructure/portal'
import { ThemeToggle } from '../providers/ThemeToggle'
import { useLogout } from '../providers/session'
import './subscriber.css'
const links = [
  ['', 'الرئيسية'],
  ['meters', 'عداداتي'],
  ['consumption', 'الاستهلاك'],
  ['invoices', 'الفواتير'],
  ['wallet', 'المحفظة'],
  ['faults', 'الدعم'],
]
const route = (key: string) => '/subscriber' + (key ? '/' + key : '')
export default function SubscriberLayout({
  user,
  page,
  title,
  children,
}: {
  user: Principal
  page: string
  title: string
  children: ReactNode
}) {
  const [open, set] = useState(false),
    [profile, toggle] = useState(false),
    ref = useRef<HTMLDivElement>(null)
  const logout = useLogout()
  const notices = useQuery({
    queryKey: ['subscriber', user.id, 'notifications'],
    queryFn: portal.notifications,
    refetchInterval: 30000,
  })
  const notice = useQuery({
    queryKey: ['notice'],
    queryFn: async () => (await http.get<{ notice: string }>('/admin/settings')).data.notice,
  })
  const unread = notices.data?.filter((n) => !n.readAt).length ?? 0
  const active =
    page === 'links'
      ? 'meters'
      : page === 'objections'
        ? 'faults'
        : page === 'payments'
          ? 'wallet'
          : page
  useEffect(() => {
    window.scrollTo(0, 0)
    set(false)
    toggle(false)
  }, [page])
  useEffect(() => {
    function close(e: Event) {
      if (!ref.current?.contains(e.target as Node)) toggle(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') toggle(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const nav = (
    <nav aria-label="خدمات المشترك">
      {links.map(([key, label]) => (
        <Link
          key={key}
          to={route(key)}
          onClick={() => set(false)}
          aria-current={active === key ? 'page' : undefined}
        >
          {label}
          {active === key && <motion.i layoutId="subscriber-nav" />}
        </Link>
      ))}
    </nav>
  )
  return (
    <div className="subscriber-site">
      <header>
        <div className="subscriber-bar">
          <button className="sub-mobile" aria-label="فتح القائمة" onClick={() => set(true)}>
            <Menu />
          </button>
          <Link to={route('')}>
            <Brand />
          </Link>
          {nav}
          <div className="subscriber-tools">
            <Link
              to={route('notifications')}
              className="sub-bell"
              aria-label={'الإشعارات غير المقروءة ' + unread}
            >
              <Bell size={22} />
              {unread > 0 && <b>{unread}</b>}
            </Link>
            <div ref={ref}>
              <button
                className="sub-account"
                aria-label="قائمة الحساب"
                aria-expanded={profile}
                onClick={() => toggle(!profile)}
              >
                <Avatar name={user.name} />
                <ChevronDown size={16} />
              </button>
              {profile && (
                <div className="sub-popup">
                  <strong>{user.name}</strong>
                  <Link to={route('profile')}>الملف الشخصي</Link>
                  <Link to={route('settings')}>الإعدادات</Link>
                  <div className="between">
                    المظهر
                    <ThemeToggle />
                  </div>
                  <button
                    className="sub-account"
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                  >
                    <LogOut size={17} />
                    تسجيل الخروج
                  </button>
                  {logout.isError && <span role="alert">تعذر الخروج</span>}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <Drawer title="خدماتي" open={open} onOpenChange={set}>
        <div className="sub-drawer">{nav}</div>
      </Drawer>
      <main>
        <div className="between">
          <div>
            <h1>{page ? title : 'أهلاً، ' + user.name}</h1>
            {!page && <small>ملخّص خدمات الكهرباء الخاصة بك</small>}
          </div>
          {active === 'faults' && (
            <Link className="text-link" to={route(page === 'faults' ? 'objections' : 'faults')}>
              {page === 'faults' ? 'الاعتراضات' : 'بلاغات الأعطال'}
            </Link>
          )}
          {active === 'wallet' && (
            <Link className="text-link" to={route(page === 'wallet' ? 'payments' : 'wallet')}>
              {page === 'wallet' ? 'سجل المدفوعات' : 'المحفظة'}
            </Link>
          )}
        </div>
        {notice.data && <p className="panel">{notice.data}</p>}
        {children}
      </main>
    </div>
  )
}
