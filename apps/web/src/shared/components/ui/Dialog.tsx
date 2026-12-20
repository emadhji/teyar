import * as R from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
export interface DialogProps {
  title: string
  children: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  drawer?: boolean
}
export function Dialog({ title, children, open, onOpenChange, drawer }: DialogProps) {
  return (
    <R.Root open={open} onOpenChange={onOpenChange}>
      <R.Portal>
        <R.Overlay className="overlay" />
        <R.Content dir="rtl" aria-describedby={undefined} className={drawer ? 'drawer' : 'modal'}>
          <div className="between">
            <R.Title>{title}</R.Title>
            <R.Close asChild>
              <IconButton label="إغلاق">
                <X />
              </IconButton>
            </R.Close>
          </div>
          {children}
        </R.Content>
      </R.Portal>
    </R.Root>
  )
}
