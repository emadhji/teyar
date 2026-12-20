import type { ReactNode } from 'react'
import { ArrowDown, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ElectricityTower } from '../components/ElectricityTower'
export function HeroSection({ children, register }: { children: ReactNode; register: boolean }) {
  return (
    <section className="power-hero" data-spy id="home">
      <div className="landing-width hero-grid">
        <div className="power-copy">
          <h1>
            من العداد إلى الفاتورة،<span>كل شيء بين يديك.</span>
          </h1>
          <p>
            {register
              ? 'أنشئ حسابك الآن واربط عدادك الإلكتروني حين تكون مستعداً.'
              : 'تابع استهلاكك الكهربائي، وأدر عداداتك، وسدّد فواتيرك، وتابع بلاغاتك من منصة رقمية واحدة بكل سهولة وشفافية.'}
          </p>
          {!register && (
            <div className="hero-actions">
              <Link className="btn primary" to="/register">
                إنشاء حساب مجاني <ArrowLeft size={18} />
              </Link>
              <a href="#services">
                اكتشف خدماتنا <ArrowDown size={17} />
              </a>
            </div>
          )}
        </div>
        <ElectricityTower />
        <div id="login" className="access-panel">
          {children}
        </div>
      </div>
    </section>
  )
}
