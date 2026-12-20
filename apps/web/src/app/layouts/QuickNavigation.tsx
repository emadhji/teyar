import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, ArrowLeft } from 'lucide-react'
import type { Role } from '@teyar/shared-types'
import { roleHome } from '@/features/auth/domain/account'
import { navigation } from '../router/navigation'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Input } from '@/shared/components/forms/Input'
export function QuickNavigation({ role }: { role: Role }) {
  const [open, set] = useState(false),
    [query, search] = useState('')
  function toggle(value: boolean) {
    search('')
    set(value)
  }
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.code === 'KeyK' &&
        !document.querySelector('[role=dialog]')
      ) {
        e.preventDefault()
        toggle(true)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  const clean = (s: string) => s.replace(/[إأآ]/g, 'ا').replace(/[ً-ْ]/g, '').trim()
  const choices = navigation(role).filter((n) => clean(n.label).includes(clean(query)))
  return (
    <>
      <button className="quick" aria-label="بحث في الصفحات" onClick={() => toggle(true)}>
        <Search size={18} />
        <span>بحث في الصفحات</span>
        <kbd dir="ltr">Ctrl K</kbd>
      </button>
      {open && (
        <Dialog open title="الانتقال السريع" onOpenChange={toggle}>
          <Input
            autoFocus
            label="اسم الصفحة"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter')
                e.currentTarget
                  .closest('[role=dialog]')
                  ?.querySelector<HTMLAnchorElement>('.jump a')
                  ?.click()
            }}
          />
          <nav className="jump">
            {choices.map(({ slug, label, icon: Icon }) => (
              <Link
                key={slug}
                onClick={() => toggle(false)}
                to={roleHome[role] + (slug ? '/' + slug : '')}
              >
                <Icon size={18} />
                {label}
                <ArrowLeft size={16} />
              </Link>
            ))}
            {!choices.length && <p>لا توجد صفحة بهذا الاسم</p>}
          </nav>
        </Dialog>
      )}
    </>
  )
}
