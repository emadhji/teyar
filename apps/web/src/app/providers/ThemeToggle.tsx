import { Sun, Moon } from 'lucide-react'
import { useEffect } from 'react'
import { create } from 'zustand'
import { IconButton } from '@/shared/components/ui/IconButton'
const useTheme = create<{ dark: boolean }>(() => ({
  dark: localStorage.getItem('teyar-theme') !== 'light',
}))
export function ThemeToggle() {
  const { dark } = useTheme()
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('teyar-theme', dark ? 'dark' : 'light')
  }, [dark])
  return (
    <IconButton
      variant="secondary"
      label={dark ? 'الوضع الفاتح' : 'الوضع الداكن'}
      onClick={() => useTheme.setState({ dark: !dark })}
    >
      {dark ? <Sun /> : <Moon />}
    </IconButton>
  )
}
