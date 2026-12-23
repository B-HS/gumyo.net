import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { HeroSection } from '@/features/landing/hero-section'
import { FeatureSection } from '@/features/landing/feature-section'
import { CtaSection } from '@/features/landing/cta-section'
import { LandingFooter } from '@/features/landing/landing-footer'

const Page = () => (
    <div className='flex flex-1 flex-col'>
        <HeroSection />
        <FeatureSection />
        <CtaSection />
        <LandingFooter />
        <GoToTopRail />
    </div>
)

export default Page
