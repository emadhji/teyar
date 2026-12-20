import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { LandingPage } from '@/features/landing/LandingPage'
export function AuthLayout({ children }: { children: ReactNode }) {
  return <LandingPage register={useLocation().pathname === '/register'}>{children}</LandingPage>
}
