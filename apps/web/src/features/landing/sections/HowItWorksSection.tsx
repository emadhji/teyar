import { motion, useScroll, useReducedMotion } from 'motion/react'
import { useRef } from 'react'
const steps = [
  ['أنشئ حسابك', 'أدخل بياناتك واختر منطقة السكن.'],
  ['اربط عدادك', 'أرسل رقم العداد للمراجعة وانتظر الموافقة.'],
  ['تابع استهلاكك', 'تظهر البيانات عند وصول قراءات العداد.'],
  ['سدّد فاتورتك', 'اختر فاتورة صادرة وأكّد الدفع من المحفظة.'],
]
export function HowItWorksSection() {
  const target = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target, offset: ['start 90%', 'center 55%'] })
  const reduced = useReducedMotion()
  return (
    <section data-spy id="steps" ref={target}>
      <div className="landing-width">
        <small>كيف تعمل؟</small>
        <h2>أربع خطوات للبدء</h2>
        <ol className="work-steps">
          {steps.map(([title, text], i) => (
            <li key={title}>
              {i === 0 && (
                <motion.i aria-hidden="true" style={{ scaleX: reduced ? 1 : scrollYProgress }} />
              )}
              <b>0{i + 1}</b>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
