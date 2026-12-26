import type { FC } from 'react'
import { IntroCta } from '@features/trip/intro/intro-cta'
import { IntroFeatures } from '@features/trip/intro/intro-features'
import { IntroHero } from '@features/trip/intro/intro-hero'
import { IntroHowItWorks } from '@features/trip/intro/intro-how-it-works'
import { IntroShowcase } from '@features/trip/intro/intro-showcase'

export const IntroWidget: FC = () => (
    <>
        <IntroHero />
        <IntroFeatures />
        <IntroHowItWorks />
        <IntroShowcase />
        <IntroCta />
    </>
)
