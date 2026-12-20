import { LoaderCircle } from 'lucide-react'
import type { ButtonProps } from './Button.types'
import { styles } from './Button.variants'
export function Button({
  loading,
  disabled,
  children,
  variant,
  size,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={styles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading && <LoaderCircle className="spin" size={18} aria-hidden />}
      {children}
    </button>
  )
}
