import { CheckCheck } from 'lucide-react'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { EmptyState } from '@/shared/components/feedback/States'
import { date } from '@/shared/format'
import { portal } from '../../infrastructure/portal'
import { Feedback, Result } from '../Shared'
import { useAction, useResource } from '../usePortal'
function MarkRead({ id }: { id: number }) {
  const action = useAction(() => portal.read(id))
  return (
    <div>
      <Button
        variant="secondary"
        size="compact"
        loading={action.isPending}
        onClick={() => action.mutate()}
      >
        <CheckCheck size={17} />
        {id ? 'تحديد كمقروء' : 'قراءة الكل'}
      </Button>
      <Feedback action={action} />
    </div>
  )
}
export function Notifications() {
  const query = useResource('notifications', portal.notifications)
  return (
    <Card>
      <Result query={query}>
        {(list) =>
          list.length ? (
            <>
              <div className="between">
                <h2>آخر الإشعارات</h2>
                {list.some((n) => !n.readAt) && <MarkRead id={0} />}
              </div>
              {list.map((n) => (
                <div key={n.id} className="between detail">
                  <div>
                    <strong>{n.message}</strong>
                    <p>{date(n.createdAt)}</p>
                  </div>
                  {!n.readAt ? <MarkRead id={n.id} /> : <small>مقروء</small>}
                </div>
              ))}
            </>
          ) : (
            <EmptyState text="لا توجد إشعارات" />
          )
        }
      </Result>
    </Card>
  )
}
