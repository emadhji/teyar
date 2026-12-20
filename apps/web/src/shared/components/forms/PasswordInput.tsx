import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Input, type InputProps } from './Input'
import { IconButton } from '../ui/IconButton'
export function PasswordInput(props: InputProps) {
  const [show, set] = useState(false)
  return (
    <Input
      {...props}
      icon={<LockKeyhole />}
      type={show ? 'text' : 'password'}
      action={
        <IconButton
          label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          onClick={() => set(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </IconButton>
      }
    />
  )
}
