import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FeatureCell } from '@features/landing/feature-cell'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { INTRO_FEATURES } from '@features/trip/intro/intro.constant'
import { MOTION_STAGGER } from '@shared/trip/lib/motion'
import { Reveal } from '@shared/trip/ui/reveal'
import { LineGrid } from '@shared/ui/line-grid'
import { Section } from '@shared/ui/section'

export const IntroFeatures: FC = () => {
    const t = useTranslations('intro.features')

    return (
        <Section title={t('eyebrow')}>
            <LandingSplit
                start={
                    <Reveal>
                        <LeadText title={t('title')} description={t('description')} />
                    </Reveal>
                }>
                <LineGrid className='sm:grid-cols-2 lg:grid-cols-3 min-[160rem]:grid-cols-6'>
                    {INTRO_FEATURES.map(({ id, icon: Icon }, index) => (
                        <li key={id} className='min-w-0 bg-card p-4'>
                            <Reveal delay={index * MOTION_STAGGER}>
                                <FeatureCell marker={<Icon />} title={t(`items.${id}.title`)} description={t(`items.${id}.description`)} />
                            </Reveal>
                        </li>
                    ))}
                </LineGrid>
            </LandingSplit>
        </Section>
    )
}
