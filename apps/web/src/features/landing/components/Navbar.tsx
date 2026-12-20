import { Link } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Brand } from '@/shared/components/ui/Brand'
import { ThemeToggle } from '@/app/providers/ThemeToggle'
import { useScrollSpy } from '../hooks/useScrollSpy'
const links = [
  ['home', 'الرئيسية'],
  ['about', 'عن المنصة'],
  ['services', 'خدماتنا'],
  ['steps', 'كيف تعمل؟'],
  ['preview', 'جولة'],
  ['faq', 'الأسئلة الشائعة'],
]
export function Navbar({ register }: { register: boolean }) {
  const { active, compact, bar } = useScrollSpy()
  const [open, toggle] = useState(false)
  const items = links.map(([id, text]) => (
    <a
      key={id}
      href={'#' + id}
      aria-current={active === id ? 'location' : undefined}
      onClick={() => toggle(false)}
    >
      {text}
      {active === id && <motion.i layoutId="line" transition={{ duration: 0.26 }} />}
    </a>
  ))
  return (
    <header className={'landing-nav' + (compact ? ' compact' : '')}>
      <div className="landing-width">
        <Link to="/login" aria-label="تيّار">
          <Brand />
        </Link>
        {!register && <nav aria-label="أقسام الصفحة">{items}</nav>}
        <div className="nav-tools">
          <ThemeToggle />
          {register ? (
            <Link className="outline-action" to="/login">
              تسجيل الدخول
            </Link>
          ) : (
            <>
              {active !== 'home' ? (
                <a className="outline-action" href="#login">
                  تسجيل الدخول
                </a>
              ) : (
                <Link className="outline-action" to="/register">
                  إنشاء حساب
                </Link>
              )}
              <button
                type="button"
                className="nav-menu"
                aria-label="فتح القائمة"
                onClick={() => toggle(true)}
              >
                <Menu />
              </button>
              <Dialog drawer title="أقسام الصفحة" open={open} onOpenChange={toggle}>
                <nav className="mobile-links">
                  {items}
                  <a href="#login" onClick={() => toggle(false)}>
                    تسجيل الدخول
                  </a>
                </nav>
              </Dialog>
            </>
          )}
        </div>
      </div>
      {!register && <div className="electric-progress" ref={bar} aria-hidden="true" />}
    </header>
  )
}
