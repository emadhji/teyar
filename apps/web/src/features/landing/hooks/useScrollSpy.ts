import { useEffect, useState, useRef } from 'react'
export function useScrollSpy() {
  const [active, set] = useState('home'),
    [compact, shrink] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-spy]'))
    function update() {
      const distance = document.documentElement.scrollHeight - innerHeight
      const value = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0
      if (bar.current) bar.current.style.width = value * 100 + '%'
      shrink(scrollY > 48)
      const current = sections
        .filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.32)
        .pop()
      set(value > 0.998 ? 'faq' : (current?.id ?? 'home'))
    }
    const observer = new ResizeObserver(update)
    observer.observe(document.body)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return { active, compact, bar }
}
