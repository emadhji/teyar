import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Dialog } from '@/shared/components/ui/Dialog'
import { Button } from '@/shared/components/ui/Button'
import { PasswordInput } from '@/shared/components/forms/PasswordInput'
import { Select } from '@/shared/components/forms/Select'
import { Input } from '@/shared/components/forms/Input'
import { money } from '@/shared/format'
import { portal } from '../../infrastructure/portal'
import type { Bill } from '../../domain/models'
import { useAction } from '../usePortal'
import { Feedback, Detail } from '../Shared'
import { transactionDocument, billDocument } from './document'
import { DocumentPanel } from './DocumentPanel'
export function PaymentDialog({
  bill,
  balance,
  close,
}: {
  bill?: Bill
  balance: number
  close: () => void
}) {
  const [amount, setAmount] = useState(String(bill?.total ?? 50000)),
    [password, setPassword] = useState('')
  const [method, choose] = useState('wallet'),
    [review, setReview] = useState(false)
  const [requestId] = useState(() => crypto.randomUUID())
  const cost = Number(amount)
  const short = bill && cost > balance
  const action = useAction(async () => {
    if (bill) return billDocument({ ...bill, payment: await portal.pay(bill.id, password) }, true)
    return transactionDocument(await portal.topup(cost, requestId, password, method))
  })
  return (
    <Dialog
      open
      title={action.data ? 'تمت العملية بنجاح' : bill ? 'تأكيد سداد الفاتورة' : 'شحن المحفظة'}
      onOpenChange={(v) => {
        if (!v && !action.isPending) close()
      }}
    >
      {action.data ? (
        <DocumentPanel doc={action.data} />
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (!bill && !review) {
              setReview(true)
              return
            }
            if (!action.isPending && !short) action.mutate()
          }}
        >
          <p>بوابة دفع تجريبية · لا تُستخدم أموال حقيقية</p>
          <Detail title="الرصيد المتاح" value={money(balance)} />
          {bill ? (
            <Detail title={'فاتورة رقم ' + bill.id} value={money(cost)} />
          ) : review ? (
            <>
              <Detail
                title="طريقة الشحن"
                value={
                  method === 'wallet'
                    ? 'محفظة تجريبية'
                    : method === 'card'
                      ? 'بطاقة تجريبية'
                      : 'قسيمة تجريبية'
                }
              />
              <Detail title="الرصيد بعد الشحن" value={money(cost + balance)} />
              <button type="button" className="text-link" onClick={() => setReview(false)}>
                تعديل العملية
              </button>
            </>
          ) : (
            <>
              <Select
                label="وسيلة الشحن التجريبية"
                value={method}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="wallet">محفظة إلكترونية</option>
                <option value="card">بطاقة مصرفية</option>
                <option value="voucher">رمز شحن</option>
              </Select>
              <small>لا تدخل بيانات مصرفية. تُحاكى الوسيلة المختارة داخل المنصة.</small>
              <Input
                label="مبلغ الشحن بالليرة السورية"
                type="number"
                min={1}
                max={1000000}
                step={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <div className="actions">
                {[25000, 50000, 100000].map((n) => (
                  <Button
                    variant="secondary"
                    size="compact"
                    key={n}
                    onClick={() => setAmount(String(n))}
                  >
                    {money(n)}
                  </Button>
                ))}
              </div>
            </>
          )}
          {!bill && !review ? (
            <Button type="submit">مراجعة الشحن</Button>
          ) : short ? (
            <>
              <p>ينقصك {money(cost - balance)} لإتمام السداد.</p>
              <Link className="btn primary" to={'/subscriber/wallet?bill=' + bill.id}>
                اشحن الآن
              </Link>
            </>
          ) : (
            <>
              <PasswordInput
                autoComplete="current-password"
                label="كلمة المرور للتأكيد"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Feedback action={action} />
              <Button loading={action.isPending} type="submit">
                {bill ? 'تأكيد السداد' : 'تأكيد الشحن'} · {money(cost)}
              </Button>
            </>
          )}
        </form>
      )}
    </Dialog>
  )
}
