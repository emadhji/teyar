import { QRCodeCanvas } from 'qrcode.react'
import { useRef, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { Button } from '@/shared/components/ui/Button'
import { money } from '@/shared/format'
import { useSession } from '@/app/providers/session'
import { Detail } from '../Shared'
import type { DocumentData } from './document'
export function DocumentPanel({ doc }: { doc: DocumentData }) {
  const qr = useRef<HTMLCanvasElement>(null)
  const name = useSession().data?.name ?? ''
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false)
  async function save() {
    setBusy(true)
    setError(false)
    try {
      await (await import('./savePdf')).savePdf(doc, name, qr.current)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="printable">
        <h2 className="sub-account">
          <img src="/bolt.svg" alt="" width="32" />
          تيّار · {doc.title}
        </h2>
        <Detail title="المشترك" value={name} />
        {doc.lines.map(([k, v]) => (
          <Detail key={k} title={k} value={<bdi>{v}</bdi>} />
        ))}
        <Detail title="المبلغ" value={money(doc.total)} />
        {doc.invoiceId && (
          <div className="between">
            <QRCodeCanvas
              ref={qr}
              value={location.origin + '/verify/' + doc.invoiceId}
              size={132}
              marginSize={4}
            />
            <small>امسح الرمز لمطابقة الفاتورة بعد تسجيل الدخول.</small>
          </div>
        )}
        <small>مستند تجريبي</small>
      </div>
      <div className="actions">
        <Button variant="secondary" loading={busy} onClick={save}>
          <Download size={17} />
          تحميل PDF
        </Button>
        <Button variant="secondary" onClick={() => window.print()}>
          <Printer size={17} />
          طباعة
        </Button>
      </div>
      {error && <p role="alert">تعذّر إنشاء الملف. يمكنك حفظه عبر الطباعة.</p>}
    </>
  )
}
