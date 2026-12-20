import { useState } from 'react'
import { Brand } from '@/shared/components/ui/Brand'
import { Dialog } from '@/shared/components/ui/Dialog'
export function Footer() {
  const [page, set] = useState('')
  return (
    <footer>
      <div className="landing-width">
        <Brand />
        <a href="#services">خدماتنا</a>
        <a href="#faq">الأسئلة الشائعة</a>
        {['الخصوصية', 'شروط الاستخدام'].map((v) => (
          <button key={v} onClick={() => set(v)}>
            {v}
          </button>
        ))}
        <p>
          © {new Date().getFullYear()} تيّار · مشروع تخرّج. الشحن والسداد تجريبيان والربط بشركة
          الكهرباء غير متاح حالياً.
        </p>
      </div>
      <Dialog title={page} open={!!page} onOpenChange={() => set('')}>
        <p>
          {page === 'الخصوصية'
            ? 'يحفظ النظام بيانات الحساب والمنطقة والعدادات والحركات المالية لتقديم الخدمة وفق صلاحيات المستخدمين. يُحفظ البريد على هذا الجهاز عند اختيار تذكّر بريدي. استخدم بيانات تجريبية فقط.'
            : 'المنصة مخصّصة للعرض التعليمي. استخدم حسابك وعدادات التجربة المصرّح لك بها فقط. لا تمثل الإيصالات معاملات مالية حقيقية أو تسوية لدى شركة الكهرباء.'}
        </p>
      </Dialog>
    </footer>
  )
}
