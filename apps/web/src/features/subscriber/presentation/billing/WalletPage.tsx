import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Card } from '@/shared/components/ui/Card'
import { Button } from '@/shared/components/ui/Button'
import { Dialog } from '@/shared/components/ui/Dialog'
import { DataTable } from '@/shared/components/tables/DataTable'
import { date, money } from '@/shared/format'
import { Result } from '../Shared'
import { useBills, useWallet } from '../usePortal'
import { PaymentDialog } from './PaymentDialog'
import { DocumentPanel } from './DocumentPanel'
import { entryName, billDocument, transactionDocument } from './document'
import type { Entry } from '../../domain/models'
export function WalletPage() {
  const [params] = useSearchParams()
  const [open, setOpen] = useState(params.has('bill') || params.has('topup')),
    [entry, setEntry] = useState<Entry>()
  const wallet = useWallet()
  return (
    <Result query={wallet}>
      {(w) => (
        <>
          <Card className="balance between">
            <div>
              <span>الرصيد المتاح</span>
              <h2>{money(w.balance)}</h2>
            </div>
            <Button onClick={() => setOpen(true)}>
              <Plus /> شحن المحفظة
            </Button>
          </Card>
          {params.has('bill') && (
            <Link
              className="text-link"
              to={'/subscriber/invoices?id=' + Number(params.get('bill'))}
            >
              العودة إلى الفاتورة للسداد
            </Link>
          )}
          <Card>
            <h2>آخر الحركات</h2>
            <DataTable
              columns={['التاريخ', 'الحركة', 'القيمة', 'الرصيد بعدها', 'التفاصيل']}
              rows={w.entries.map((e) => [
                date(e.createdAt),
                entryName[e.kind],
                money(e.amount),
                money(e.balanceAfter),
                <button className="text-link" onClick={() => setEntry(e)}>
                  عرض الإيصال
                </button>,
              ])}
            />
          </Card>
          {open && <PaymentDialog balance={w.balance} close={() => setOpen(false)} />}
          {entry && (
            <Dialog title="تفاصيل الحركة" open onOpenChange={() => setEntry(undefined)}>
              <DocumentPanel doc={transactionDocument(entry)} />
            </Dialog>
          )}
        </>
      )}
    </Result>
  )
}
export function Payments() {
  const [params, set] = useSearchParams()
  const bills = useBills()
  return (
    <Result query={bills}>
      {(rows) => {
        const paid = rows
          .filter((b) => b.payment)
          .sort((a, b) => b.payment!.paidAt.localeCompare(a.payment!.paidAt))
        const bill = paid.find((b) => b.id === Number(params.get('id')))
        return (
          <Card>
            {bill ? (
              <div className="stack">
                <button className="text-link" onClick={() => set({})}>
                  كل المدفوعات
                </button>
                <DocumentPanel doc={billDocument(bill, true)} />
              </div>
            ) : (
              <DataTable
                columns={['تاريخ الدفع', 'الفاتورة', 'العداد', 'المبلغ', 'الإيصال']}
                rows={paid.map((b) => [
                  date(b.payment!.paidAt),
                  b.id,
                  b.meterNo,
                  money(b.total),
                  <button className="text-link" onClick={() => set({ id: String(b.id) })}>
                    {b.payment?.refund ? 'إيصال · مستردة' : 'عرض الإيصال'}
                  </button>,
                ])}
              />
            )}
          </Card>
        )
      }}
    </Result>
  )
}
