import { NavLink } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Brand } from '@/shared/components/ui/Brand'
import type { Role } from '@teyar/shared-types'
import { roleHome } from '@/features/auth/domain/account'
import { navigation } from '../router/navigation'
import { useLogout } from '../providers/session'
export function Sidebar({ role, close }: { role: Role; close: () => void }) {
  const logout = useLogout()
  return (
    <div className="rail">
      <Brand />
      <nav>
        {navigation(role).map(({ slug, label, icon: Icon }) => (
          <NavLink key={slug} onClick={close} end to={roleHome[role] + (slug ? '/' + slug : '')}>
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>
      <button disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut size={20} />
        تسجيل الخروج
      </button>
      {logout.isError && <span role="alert">تعذّر تسجيل الخروج، أعد المحاولة.</span>}
    </div>
  )
}
