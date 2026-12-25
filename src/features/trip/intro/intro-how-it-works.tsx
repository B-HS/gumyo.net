import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { StepList } from '@features/landing/step-list'
import { INTRO_STEPS } from '@features/trip/intro/intro.constant'
import { Reveal } from '@shared/trip/ui/reveal'
import { StaggerItem } from '@shared/trip/ui/stagger-item'
import { StaggerList } from '@shared/trip/ui/stagger-list'
import { Section } from '@shared/ui/section'

export const IntroHowItWorks: FC = () => {
    const t = useTranslations('intro.steps')
    const steps = INTRO_STEPS.map(({ id }) => ({ id, title: t(`items.${id}.title`), description: t(`items.${id}.description`) }))

    return (
        <Section title={t('eyebrow')}>
            <LandingSplit
                start={
                    <Reveal>
                        <LeadText title={t('title')} description={t('description')} />
                    </Reveal>
                }>
                <StaggerList className='flex min-w-0 grow flex-col'>
                    <StepList steps={steps} contentComponent={StaggerItem} />
                </StaggerList>
            </LandingSplit>
        </Section>
    )
}
