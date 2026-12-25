'use client'

import { ArrowUpDown, Folder, HardDrive, Lock, Smartphone, Zap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingCta } from '@features/landing/landing-cta'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { LeadText } from '@features/landing/lead-text'
import { SiteFooter } from '@features/site-footer/site-footer'
import { SITES } from '@shared/constants/site'
import { LOGIN_PATH, WORKSPACE_PATH } from '@shared/storage/constants/site'
import { Section } from '@shared/ui/section'
import { SiteMain } from '@shared/ui/site-main'

export const StorageLanding: FC = () => {
    const t = useTranslations()

    const features = [
        { id: 'capacity', marker: <HardDrive />, title: t('featureUnlimitedTitle'), description: t('featureUnlimitedDesc') },
        { id: 'privacy', marker: <Lock />, title: t('featurePrivacyTitle'), description: t('featurePrivacyDesc') },
        { id: 'speed', marker: <Zap />, title: t('featureSpeedTitle'), description: t('featureSpeedDesc') },
        { id: 'folder', marker: <Folder />, title: t('featureFolderTitle'), description: t('featureFolderDesc') },
        { id: 'sort', marker: <ArrowUpDown />, title: t('featureSortTitle'), description: t('featureSortDesc') },
        { id: 'mobile', marker: <Smartphone />, title: t('featureMobileTitle'), description: t('featureMobileDesc') },
    ]

    return (
        <>
            <SiteMain className='gap-px bg-border'>
                <LandingSplit
                    className='flex-1 bg-background'
                    start={
                        <LandingHero
                            eyebrow='CLOUD STORAGE'
                            title={t('heroTitle')}
                            tagline={t('heroTagline')}
                            description={t('heroDescription')}
                            actions={
                                <>
                                    <Button asChild size='lg'>
                                        <Link href={WORKSPACE_PATH}>{t('heroCtaPrimary')}</Link>
                                    </Button>
                                    <Button asChild size='lg' variant='outline'>
                                        <Link href={LOGIN_PATH}>{t('heroCtaSecondary')}</Link>
                                    </Button>
                                </>
                            }
                        />
                    }>
                    <Section title={t('featuresSectionTitle')} className='flex-1'>
                        <LeadText description={t('featuresSectionSubtitle')} className='border-b border-border' />
                        <FeatureGrid items={features} className='sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-6' />
                    </Section>
                </LandingSplit>
                <LandingCta
                    title={t('ctaTitle')}
                    description={t('ctaDescription')}
                    actions={
                        <Button asChild size='lg'>
                            <Link href={LOGIN_PATH}>{t('ctaButton')}</Link>
                        </Button>
                    }
                />
            </SiteMain>
            <SiteFooter owner={SITES.storage.name} />
            <GoToTopRail />
        </>
    )
}
