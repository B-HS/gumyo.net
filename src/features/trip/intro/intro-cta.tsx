import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LandingCta } from '@features/landing/landing-cta'
import { IntroActions } from '@features/trip/intro/intro-actions'
import { Reveal } from '@shared/trip/ui/reveal'

export const IntroCta: FC = () => {
    const t = useTranslations('intro.cta')

    return (
        <div className='border-b border-border bg-card last:border-b-0'>
            <Reveal>
                <LandingCta title={t('title')} description={t('description')} note={t('note')} actions={<IntroActions />} />
            </Reveal>
        </div>
    )
}
