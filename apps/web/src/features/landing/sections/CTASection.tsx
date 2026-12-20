import { Link } from 'react-router-dom'
export function CTASection() {
  return (
    <section className="landing-cta">
      <div className="landing-width">
        <h2>ابدأ مع تيّار اليوم</h2>
        <Link className="btn primary" to="/register">
          إنشاء حساب مجاني
        </Link>
      </div>
    </section>
  )
}
