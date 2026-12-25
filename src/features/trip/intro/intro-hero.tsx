'use client'

import { motion, useScroll, useTransform } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useRef, type FC } from 'react'
import { typographyVariants } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { TripGlobeLazy } from '@features/trip/globe/trip-globe-lazy'
import { IntroActions } from '@features/trip/intro/intro-actions'
import { INTRO_HERO_ROUTES } from '@features/trip/intro/intro.constant'
import { TextReveal } from '@features/trip/intro/text-reveal'
import { useReducedMotionPreference } from '@shared/trip/hooks/use-motion-preference'
import { FadeIn } from '@shared/trip/ui/fade-in'

const SCROLL_RANGE = [0, 1]
const GLOBE_PARALLAX_DISTANCE = 56
const NO_PARALLAX = 0
const DESCRIPTION_DELAY = 0.22
const ACTIONS_DELAY = 0.32
const NOTE_DELAY = 0.42

export const IntroHero: FC = () => {
    const t = useTranslations('intro.hero')
    const heroRef = useRef<HTMLDivElement>(null)
    const prefersReducedMotion = useReducedMotionPreference()
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
    const globeOffsetY = useTransform(scrollYProgress, SCROLL_RANGE, [NO_PARALLAX, prefersReducedMotion ? NO_PARALLAX : GLOBE_PARALLAX_DISTANCE])

    return (
        <div ref={heroRef} className='flex flex-col border-b border-border'>
            <LandingSplit
                isSplitFromMedium
                start={
                    <LandingHero
                        eyebrow='TRIP'
                        title={<TextReveal text={t('title')} className={cn(typographyVariants({ variant: 'display' }), 'text-balance')} />}
                        tagline={
                            <FadeIn as='span' className='block'>
                                {t('eyebrow')}
                            </FadeIn>
                        }
                        description={
                            <FadeIn as='span' delay={DESCRIPTION_DELAY} className='block'>
                                {t('description')}
                            </FadeIn>
                        }
                        actions={
                            <FadeIn delay={ACTIONS_DELAY} className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
                                <IntroActions />
                            </FadeIn>
                        }
                    />
                }>
                <div className='flex flex-1 flex-col justify-center overflow-clip bg-background p-4 sm:p-6'>
                    <motion.div style={{ y: globeOffsetY }} className='flex flex-col items-center gap-3'>
                        <TripGlobeLazy routes={INTRO_HERO_ROUTES} variant='hero' />
                        <FadeIn as='p' delay={NOTE_DELAY} className='text-2xs text-muted-foreground'>
                            {t('globeNote')}
                        </FadeIn>
                    </motion.div>
                </div>
            </LandingSplit>
        </div>
    )
}
