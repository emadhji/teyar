import { useState } from 'react'
import type { Principal } from '@teyar/shared-types'
import { Bell } from 'lucide-react'
import { IconButton } from '@/shared/components/ui/IconButton'
import { Drawer } from '@/shared/components/ui/Drawer'
import { EmptyState, ErrorState, Skeleton } from '@/shared/components/feedback/States'
import { date } from '@/shared/format'
import { useNotifications } from '@/features/dashboard/presentation/useOverview'
export function NotificationMenu({ user }: { user: Principal }) {
  const [open, set] = useState(false)
  const items = useNotifications(user)
  return (
    <>
      <IconButton label="الإشعارات" onClick={() => set(true)}>
        <Bell />
      </IconButton>
      <Drawer title="الإشعارات" open={open} onOpenChange={set}>
        {items.isError ? (
          <ErrorState retry={items.refetch} />
        ) : !items.data ? (
          <Skeleton />
        ) : !items.data.length ? (
          <EmptyState text="لا توجد إشعارات" />
        ) : (
          items.data.map((n) => (
            <div key={n.id}>
              {n.message}
              <p>{date(n.createdAt)}</p>
            </div>
          ))
        )}
      </Drawer>
    </>
  )
}
