'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { StepList } from '@features/landing/step-list'
import { AUTHOR_EMAIL, SITE_UPDATED_AT } from '@shared/scan-cropper/constants/site'
import { Section } from '@shared/ui/section'

const STEPS = ['step1', 'step2', 'step3', 'step4'] as const

const DETAILS = ['detail1', 'detail2', 'detail3'] as const

export const SeoContent: FC = () => {
    const t = useTranslations()
    const mailLink = (
        <Button asChild variant='link' className='h-auto p-0 text-2xs'>
            <a href={`mailto:${AUTHOR_EMAIL}`}>{AUTHOR_EMAIL}</a>
        </Button>
    )

    return (
        <Section eyebrow='HOW IT WORKS' title={t('seo.howItWorks')}>
            <LandingSplit
                ratio='wide'
                className='border-b border-border'
                start={
                    <LeadText title={t('seo.heading')} description={t('seo.intro')}>
                        <Typography variant='body' className='text-muted-foreground'>
                            {t('seo.introSecondary')}
                        </Typography>
                        <p className='text-2xs text-muted-foreground'>
                            {t('seo.byline')} · {mailLink} · {t('seo.updated', { date: new Date(SITE_UPDATED_AT) })}
                        </p>
                    </LeadText>
                }>
                <StepList steps={STEPS.map((id) => ({ id, title: t(`seo.${id}.title`), description: t(`seo.${id}.body`) }))} />
            </LandingSplit>
            <FeatureGrid
                className='sm:grid-cols-2 lg:grid-cols-3 min-[160rem]:grid-cols-6'
                items={[
                    ...DETAILS.map((id) => ({ id, title: t(`seo.${id}.title`), description: t(`seo.${id}.body`) })),
                    { id: 'why', title: t('seo.whyTitle'), description: t('seo.whyBody') },
                    { id: 'tips', title: t('seo.tipsTitle'), description: t('seo.tipsBody') },
                    {
                        id: 'formats',
                        title: t('seo.formatsTitle'),
                        description: t('seo.formatsBody'),
                        children: (
                            <p className='text-2xs text-muted-foreground'>
                                {t('seo.contact')} {mailLink}
                            </p>
                        ),
                    },
                ]}
            />
        </Section>
    )
}
