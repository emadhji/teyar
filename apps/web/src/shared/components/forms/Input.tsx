import { useId, type ComponentProps, type ReactNode } from 'react'
export interface InputProps extends ComponentProps<'input'> {
  label: string
  error?: string
  icon?: ReactNode
  action?: ReactNode
}
export function Input({ id, label, icon, error, action, ...props }: InputProps) {
  const uid = useId(),
    field = id ?? uid
  return (
    <div className="field">
      <label htmlFor={field}>{label}</label>
      <div className="control" data-invalid={!!error}>
        {icon}
        <input
          id={field}
          aria-invalid={!!error}
          aria-describedby={error ? field + 'error' : undefined}
          {...props}
        />
        {action}
      </div>
      {error && (
        <small role="alert" id={field + 'error'}>
          {error}
        </small>
      )}
    </div>
  )
}
