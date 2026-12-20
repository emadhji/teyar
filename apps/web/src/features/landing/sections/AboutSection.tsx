import { Gauge, ReceiptText, Wallet } from 'lucide-react'
export function AboutSection() {
  return (
    <section data-spy id="about">
      <div className="landing-width about-grid">
        <div>
          <small>عن المنصة</small>
          <h2>كيف وصلت فاتورتك إلى هذا المبلغ؟</h2>
          <p>
            مع تيّار يمكنك الرجوع إلى قراءة بداية الدورة ونهايتها، ومعرفة كمية الكهرباء التي
            استهلكتها وتكلفة كل شريحة، ثم مطابقة المبلغ مع إيصال السداد.
          </p>
        </div>
        <div className="flow">
          {[Gauge, ReceiptText, Wallet].map((Icon, i) => (
            <div key={i}>
              <Icon size={34} />
              {['قراءة العداد', 'تفاصيل الفاتورة', 'إيصال الدفع'][i]}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
