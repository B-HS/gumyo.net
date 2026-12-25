import type { FC } from 'react'
import { IntroCta, type IntroCtaProps } from '@features/trip/intro/intro-cta'
import { IntroFeatures } from '@features/trip/intro/intro-features'
import { IntroHero } from '@features/trip/intro/intro-hero'
import { IntroHowItWorks } from '@features/trip/intro/intro-how-it-works'
import { IntroShowcase } from '@features/trip/intro/intro-showcase'

export type IntroWidgetProps = IntroCtaProps

export const IntroWidget: FC<IntroWidgetProps> = ({ isEmailVerificationRequired }) => (
    <>
        <IntroHero />
        <IntroFeatures />
        <IntroHowItWorks />
        <IntroShowcase />
        <IntroCta isEmailVerificationRequired={isEmailVerificationRequired} />
    </>
)
