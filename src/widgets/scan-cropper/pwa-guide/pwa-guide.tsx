'use client'

import { ArrowLeft, ScanLine } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { GoToTopRail } from '@sharpening/core/components/go-to-top'
import { FeatureGrid } from '@features/landing/feature-grid'
import { LandingHero } from '@features/landing/landing-hero'
import { LandingSplit } from '@features/landing/landing-split'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { SITE_UPDATED_AT } from '@shared/scan-cropper/constants/site'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { PageScrollTools } from '@shared/ui/page-scroll-tools'
import { Section } from '@shared/ui/section'
import { ScanCropperHeader } from '@widgets/scan-cropper/site-header/site-header'

const DEVICES = [
    { id: 'ios', marker: '01' },
    { id: 'android', marker: '02' },
    { id: 'desktop', marker: '03' },
] as const

const STEPS = ['step1', 'step2', 'step3'] as const

const NOTES = ['offline', 'privacy', 'photos'] as const

const SCREENSHOT = { src: '/screenshots/home-mobile.png', width: 195, height: 422 } as const

export const PwaGuide: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const homePath = getLocalizedPath('scan-cropper', '/', locale)

    return (
        <>
            <ScanCropperHeader action={<BarButton label={t('pwa.open')} icon={<ScanLine />} href={homePath} linkComponent='a' isCollapsible />} />
            <main className='flex flex-col'>
                <LandingSplit
                    ratio='rail'
                    className='border-b border-border'
                    start={
                        <LandingHero
                            eyebrow={t('pwa.eyebrow')}
                            title={t('pwa.title')}
                            description={t('pwa.intro')}
                            actions={
                                <>
                                    <Button asChild size='lg'>
                                        <a href={homePath}>
                                            <ScanLine aria-hidden='true' />
                                            {t('pwa.open')}
                                        </a>
                                    </Button>
                                    <span className='text-2xs text-muted-foreground sm:self-center'>
                                        {t('seo.updated', { date: new Date(SITE_UPDATED_AT) })}
                                    </span>
                                </>
                            }
                        />
                    }>
                    <div className='flex flex-1 items-center justify-center bg-background p-6'>
                        <Image {...SCREENSHOT} alt={t('pwa.screenshotAlt')} unoptimized className='border border-border' />
                    </div>
                </LandingSplit>
                <Section title={t('pwa.installTitle')}>
                    <FeatureGrid
                        className='lg:grid-cols-3'
                        items={DEVICES.map(({ id, marker }) => ({
                            id,
                            marker,
                            title: t(`pwa.${id}.title`),
                            children: (
                                <>
                                    <ol className='flex flex-col gap-2'>
                                        {STEPS.map((step, index) => (
                                            <li key={step} className='flex gap-2 text-xs text-foreground'>
                                                <span className='shrink-0 font-mono text-muted-foreground tabular-nums'>{index + 1}</span>
                                                <span className='min-w-0'>{t(`pwa.${id}.${step}`)}</span>
                                            </li>
                                        ))}
                                    </ol>
                                    <p className='text-2xs text-muted-foreground'>{t(`pwa.${id}.note`)}</p>
                                </>
                            ),
                        }))}
                    />
                </Section>
                <FeatureGrid
                    className='lg:grid-cols-3'
                    items={NOTES.map((id) => ({
                        id,
                        headingTag: 'h2',
                        title: t(`pwa.${id}.title`),
                        description: t(`pwa.${id}.body`),
                    }))}
                />
                <BottomBar
                    placement='section'
                    className='h-auto min-h-9 border-b'
                    status={<p className='py-2 text-2xs text-muted-foreground'>{t('pwa.note')}</p>}
                    actions={<BarButton label={t('pwa.back')} icon={<ArrowLeft />} href={homePath} linkComponent='a' />}
                />
            </main>
            <PageScrollTools goToTopLabel={t('ui.goToTop')} />
            <GoToTopRail className='border-t-0' />
        </>
    )
}
