import { Checkbox } from './Checkbox'
import type { ComponentProps } from 'react'
export function Switch(props: ComponentProps<typeof Checkbox>) {
  return <Checkbox {...props} role="switch" />
}
