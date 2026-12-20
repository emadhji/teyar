import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Brand } from '@/shared/components/ui/Brand'
import { ThemeToggle } from '../providers/ThemeToggle'
import { Cityscape } from '@/features/auth/presentation/Cityscape'
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <section className="auth-panel">
        <header className="between">
          <Brand />
          <ThemeToggle />
        </header>
        {children}
        <footer>
          <ShieldCheck size={18} />
          بياناتك محمية داخل المنصة
        </footer>
      </section>
      <aside className="hero">
        <Cityscape />
        <div className="hero-copy">
          <div className="eyebrow">بوابة خدمات الكهرباء</div>
          <h2>
            طاقتك، <span>بين يديك</span>
          </h2>
          <p>تابع استهلاكك وفواتير الكهرباء من مكان واحد.</p>
        </div>
      </aside>
    </main>
  )
}
