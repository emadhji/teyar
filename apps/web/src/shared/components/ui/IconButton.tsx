import { Button, type ButtonProps } from './Button'
export function IconButton({ label, ...props }: ButtonProps & { label: string }) {
  return <Button size="icon" variant="ghost" aria-label={label} title={label} {...props} />
}
