import { QuickNavigation } from './QuickNavigation'
import { CalendarDays } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { http } from '@/shared/infrastructure/api'
import { useState, type ReactNode } from 'react'
import type { Principal } from '@teyar/shared-types'
import { Menu } from 'lucide-react'
import { roleNames } from '@/features/auth/domain/account'
import { Avatar } from '@/shared/components/ui/Avatar'
import { Drawer } from '@/shared/components/ui/Drawer'
import { IconButton } from '@/shared/components/ui/IconButton'
import { ThemeToggle } from '../providers/ThemeToggle'
import { Sidebar } from './Sidebar'
import { NotificationMenu } from './NotificationMenu'
export function DashboardLayout({
  user,
  title,
  children,
}: {
  user: Principal
  title: string
  children: ReactNode
}) {
  const [open, set] = useState(false)
  const notice = useQuery({
    queryKey: ['notice'],
    queryFn: async () => (await http.get<{ notice: string }>('/admin/settings')).data.notice,
  })
  const nav = <Sidebar role={user.role} close={() => set(false)} />
  return (
    <div className="workspace">
      <aside>{nav}</aside>
      <Drawer open={open} onOpenChange={set} title="القائمة">
        {nav}
      </Drawer>
      <div className="desk">
        <header className="between">
          <div className="profile">
            <div className="mobile">
              <IconButton label="فتح القائمة" onClick={() => set(true)}>
                <Menu />
              </IconButton>
            </div>
            <Avatar name={user.name} />
            <div>
              <strong>{user.name}</strong>
              <small>{roleNames[user.role]}</small>
            </div>
          </div>
          <div className="profile">
            <QuickNavigation role={user.role} />
            <NotificationMenu user={user} />
            <ThemeToggle />
          </div>
        </header>
        <main>
          <div className="between page-heading">
            <h1>{title}</h1>
            <small>
              <CalendarDays size={16} />
              {new Date().toLocaleDateString('ar-SY-u-nu-latn', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </small>
          </div>
          {notice.data && (
            <p role="status" className="panel" style={{ overflowWrap: 'anywhere' }}>
              {notice.data}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  )
}
