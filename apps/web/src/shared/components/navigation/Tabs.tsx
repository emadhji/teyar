import * as T from '@radix-ui/react-tabs'
import type { ReactNode } from 'react'
export function Tabs({ tabs }: { tabs: { title: string; content: ReactNode }[] }) {
  return (
    <T.Root dir="rtl" defaultValue={tabs[0]?.title}>
      <T.List className="tab-list">
        {tabs.map((t) => (
          <T.Trigger value={t.title} key={t.title}>
            {t.title}
          </T.Trigger>
        ))}
      </T.List>
      {tabs.map((t) => (
        <T.Content key={t.title} value={t.title}>
          {t.content}
        </T.Content>
      ))}
    </T.Root>
  )
}
