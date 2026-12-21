import { lazy, Suspense } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { roleHome, roleNames } from '@/features/auth/domain/account'
import { LoadingSpinner, ErrorState } from '@/shared/components/feedback/States'
import { DashboardLayout } from '../layouts/DashboardLayout'
import { useSession } from '../providers/session'
import { navigation } from './navigation'
const Register = lazy(() => import('@/features/onboarding/presentation/Register'))
const LoginPage = lazy(() =>
  import('@/features/auth/presentation/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const Accountant = lazy(() => import('@/features/accountant/presentation/Accountant'))
const SubscriberLayout = lazy(() => import('../layouts/SubscriberLayout'))
const Subscriber = lazy(() => import('@/features/subscriber/presentation/Subscriber'))
const Admin = lazy(() => import('@/features/admin/presentation/Admin'))
export function App() {
  const { pathname } = useLocation()
  const session = useSession()
  if (session.isPending) return <LoadingSpinner />
  if (session.isError) return <ErrorState retry={session.refetch} />
  const user = session.data
  const verify = pathname.match(/^\/verify\/(\d+)$/)?.[1]
  if (user && verify)
    return <Navigate replace to={roleHome[user.role] + '/invoices?id=' + verify} />
  if (!user)
    return verify || pathname === '/login' || pathname === '/register' ? (
      <Suspense fallback={<LoadingSpinner />}>
        {pathname === '/register' ? <Register /> : <LoginPage />}
      </Suspense>
    ) : (
      <Navigate replace to="/login" />
    )
  const home = roleHome[user.role]
  const page = navigation(user.role).find(
    (item) => pathname === home + (item.slug ? '/' + item.slug : ''),
  )
  if (!page) return <Navigate replace to={home} />
  if (user.role === 'SUBSCRIBER')
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <SubscriberLayout user={user} page={page.slug} title={page.label}>
          <Subscriber key={user.id + page.slug} page={page.slug} />
        </SubscriberLayout>
      </Suspense>
    )
  return (
    <DashboardLayout user={user} title={page.slug ? page.label : 'لوحة ' + roleNames[user.role]}>
      <Suspense fallback={<LoadingSpinner />}>
        {user.role === 'ACCOUNTANT' ? (
          <Accountant user={user} page={page.slug} key={user.id + page.slug} />
        ) : (
          <Admin key={user.id + page.slug} user={user} page={page.slug} />
        )}
      </Suspense>
    </DashboardLayout>
  )
}
