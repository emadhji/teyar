import { Gauge, ChartSpline, ReceiptText, Wallet, Bell, Wrench } from 'lucide-react'
const services = [
  [Gauge, 'متابعة الاستهلاك', 'تنقّل بين عداداتك واطّلع على آخر قراءة مسجّلة لكل عداد.'],
  [ChartSpline, 'تحليل الاستهلاك', 'قارن استهلاك الأيام والدورات لتعرف متى زاد استخدام الكهرباء.'],
  [
    ReceiptText,
    'الفواتير الإلكترونية',
    'راجع أسعار الشرائح وتواريخ الاستحقاق وقدّم اعتراضاً عند الحاجة.',
  ],
  [Wallet, 'المحفظة الرقمية', 'اشحن رصيدك وسدّد فواتيرك واحتفظ بإيصال كل عملية.'],
  [Bell, 'التنبيهات', 'حدّد ميزانية للدورة وتابع تنبيهات الاقتراب من حد الإنفاق.'],
  [Wrench, 'بلاغات الأعطال', 'أرسل بلاغاً عن عدادك وتابع مراحل الفحص والإصلاح.'],
] as const
export function ServicesSection() {
  return (
    <section data-spy id="services">
      <div className="landing-width">
        <small>خدماتنا</small>
        <h2>خدمات الكهرباء في حساب واحد</h2>
        <div className="service-grid">
          {services.map(([Icon, title, text]) => (
            <article key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
