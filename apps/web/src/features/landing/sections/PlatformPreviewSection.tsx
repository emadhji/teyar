import { useState } from 'react'
const screens = [
  ['home', 'لوحة التحكم'],
  ['consumption', 'الاستهلاك'],
  ['invoices', 'الفواتير'],
  ['wallet', 'المحفظة'],
]
export function PlatformPreviewSection() {
  const [active, set] = useState(0)
  return (
    <section id="preview" data-spy>
      <div className="landing-width">
        <small>جولة في المنصة</small>
        <h2>استكشف حساب المشترك</h2>
        <div className="preview-tabs">
          {screens.map(([slug, name], i) => (
            <button key={slug} onClick={() => set(i)} aria-pressed={i === active}>
              {name}
            </button>
          ))}
        </div>
        <figure>
          <img
            key={active}
            src={'/tour/' + screens[active][0] + '.webp'}
            width="1366"
            height="865"
            loading="lazy"
            alt={screens[active][1] + ' في حساب مشترك تجريبي'}
          />
          <figcaption>لقطة من حساب تجريبي في تيّار</figcaption>
        </figure>
      </div>
    </section>
  )
}
