import { Button } from '../ui/Button'
import { Dialog, type DialogProps } from '../ui/Dialog'
export function ConfirmDialog({ confirm, ...props }: DialogProps & { confirm: () => void }) {
  return (
    <Dialog {...props}>
      {props.children}
      <div className="between">
        <Button onClick={confirm}>تأكيد</Button>
        <Button variant="secondary" onClick={() => props.onOpenChange(false)}>
          إلغاء
        </Button>
      </div>
    </Dialog>
  )
}
