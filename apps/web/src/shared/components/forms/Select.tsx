import type { ComponentProps } from 'react'
export function Select({ label, ...props }: ComponentProps<'select'> & { label: string }) {
  return (
    <label className="field">
      {label}
      <select className="control" {...props} />
    </label>
  )
}
