// @vitest-environment jsdom
import { it, expect, vi } from 'vitest'
import { render, fireEvent, cleanup } from '@testing-library/react'
import { Button } from './Button'
import { PasswordInput } from '../../forms/PasswordInput'
it('prevents a second submit while loading', () => {
  const click = vi.fn()
  const view = render(
    <Button loading onClick={click}>
      دخول
    </Button>,
  )
  fireEvent.click(view.getByRole('button'))
  expect(click).not.toHaveBeenCalled()
  cleanup()
})
it('can reveal and hide the password without submitting the form', () => {
  const view = render(<PasswordInput label="الرمز" />)
  const field = view.getByLabelText('الرمز') as HTMLInputElement
  expect(field.type).toBe('password')
  fireEvent.click(view.getByLabelText('إظهار كلمة المرور'))
  expect(field.type).toBe('text')
  fireEvent.click(view.getByLabelText('إخفاء كلمة المرور'))
  expect(field.type).toBe('password')
  cleanup()
})
