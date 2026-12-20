import * as T from '@radix-ui/react-tooltip'
import type { ReactElement } from 'react'
export function Tooltip({ text, children }: { text: string; children: ReactElement }) {
  return (
    <T.Provider>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal>
          <T.Content className="tip" sideOffset={6}>
            {text}
          </T.Content>
        </T.Portal>
      </T.Root>
    </T.Provider>
  )
}
