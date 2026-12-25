import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { LandingCta } from '@features/landing/landing-cta'
import { IntroActions } from '@features/trip/intro/intro-actions'
import { Reveal } from '@shared/trip/ui/reveal'

export type IntroCtaProps = { isEmailVerificationRequired: boolean }

export const IntroCta: FC<IntroCtaProps> = ({ isEmailVerificationRequired }) => {
    const t = useTranslations('intro.cta')

    return (
        <div className='border-b border-border bg-card last:border-b-0'>
            <Reveal>
                <LandingCta
                    title={t('title')}
                    description={t('description')}
                    note={isEmailVerificationRequired ? undefined : t('note')}
                    actions={<IntroActions />}
                />
            </Reveal>
        </div>
    )
}
