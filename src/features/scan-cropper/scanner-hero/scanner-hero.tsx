'use client'

import { Download } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { FeatureCell } from '@features/landing/feature-cell'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'

export type ScannerHeroProps = { children: ReactNode }

const FEATURES = [
    { id: 'feature1', marker: '01' },
    { id: 'feature2', marker: '02' },
    { id: 'feature3', marker: '03' },
] as const

export const ScannerHero: FC<ScannerHeroProps> = ({ children }) => {
    const t = useTranslations()
    const locale = useLocale()

    return (
        <LandingSplit
            ratio='wide'
            className='border-b border-border lg:min-h-viewport-body'
            start={
                <>
                    <LandingHero
                        eyebrow='SCANNER'
                        title={t('hero.title')}
                        tagline={t('hero.badge')}
                        description={t('hero.description')}
                        actions={
                            <Button asChild variant='outline' size='lg'>
                                <a href={getLocalizedPath('scan-cropper', '/pwa', locale)}>
                                    <Download aria-hidden='true' />
                                    {t('pwa.guideLink')}
                                </a>
                            </Button>
                        }
                    />
                    <ul className='mt-12 grid border-t border-border sm:grid-cols-3'>
                        {FEATURES.map(({ id, marker }) => (
                            <li
                                key={id}
                                className='min-w-0 border-b border-border p-4 last:border-b-0 sm:border-e sm:border-b-0 sm:px-6 sm:last:border-e-0'>
                                <FeatureCell headingTag='h2' marker={marker} title={t(`hero.${id}.title`)} description={t(`hero.${id}.body`)} />
                            </li>
                        ))}
                    </ul>
                </>
            }>
            {children}
        </LandingSplit>
    )
}
