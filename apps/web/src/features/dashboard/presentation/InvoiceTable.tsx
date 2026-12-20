import { Badge } from '@/shared/components/ui/Badge'
import { DataTable } from '@/shared/components/tables/DataTable'
import { money, number } from '@/shared/format'
import { type Invoice, invoiceNames } from '../domain/overview'
export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  return (
    <DataTable
      columns={['الدورة', 'رقم العداد', 'الاستهلاك (ك.و.س)', 'القيمة', 'الحالة']}
      rows={invoices.map((b) => [
        b.cycleId,
        b.meterNo,
        number(Number(b.kwh)),
        money(b.total),
        <Badge
          tone={
            b.status === 'PAID'
              ? 'positive'
              : b.status === 'REVIEW'
                ? 'negative'
                : b.status === 'ISSUED'
                  ? 'warning'
                  : 'neutral'
          }
        >
          {invoiceNames[b.status]}
        </Badge>,
      ])}
    />
  )
}
