import { cva } from 'class-variance-authority'
export const styles = cva('btn', {
  variants: {
    variant: { primary: 'primary', secondary: 'secondary', danger: 'danger', ghost: 'ghost' },
    size: { normal: '', compact: 'compact', icon: 'icon' },
  },
  defaultVariants: { variant: 'primary', size: 'normal' },
})
