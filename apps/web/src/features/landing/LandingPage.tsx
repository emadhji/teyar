import { useEffect, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { Navbar } from './components/Navbar'
import { Footer } from './components/Footer'
import { HeroSection } from './sections/HeroSection'
import { AboutSection } from './sections/AboutSection'
import { ServicesSection } from './sections/ServicesSection'
import { HowItWorksSection } from './sections/HowItWorksSection'
import { PlatformPreviewSection } from './sections/PlatformPreviewSection'
import { FAQSection } from './sections/FAQSection'
import { CTASection } from './sections/CTASection'
import './landing.css'
export function LandingPage({ register, children }: { register: boolean; children: ReactNode }) {
  useEffect(() => {
    const id = location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    return () => window.scrollTo({ top: 0, behavior: 'instant' })
  }, [register])
  return (
    <MotionConfig reducedMotion="user">
      <div className={'landing' + (register ? ' signup' : '')}>
        <Navbar register={register} />
        <main>
          <HeroSection register={register}>{children}</HeroSection>
          {!register && (
            <>
              <AboutSection />
              <ServicesSection />
              <HowItWorksSection />
              <PlatformPreviewSection />
              <FAQSection />
              <CTASection />
            </>
          )}
        </main>
        {!register && <Footer />}
      </div>
    </MotionConfig>
  )
}
