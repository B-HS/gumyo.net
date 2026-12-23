'use client'

import type { FC } from 'react'
import Image from 'next/image'
import { ArrowLeft, ScanLine } from 'lucide-react'
import { LOCALE_PATH, localizedPath, type Locale } from '@shared/i18n/locale'
import type { TranslationKey } from '@shared/i18n/messages/en'
import { useI18n } from '@shared/i18n/use-i18n'
import { BrandMark } from '@shared/ui/brand-mark'
import { GitHubLink } from '@shared/ui/github-link'
import { LanguageSwitcher } from '@shared/ui/language-switcher'

const INSTALL_CARDS = [
    {
        number: '01',
        titleKey: 'pwa.ios.title',
        stepKeys: ['pwa.ios.step1', 'pwa.ios.step2', 'pwa.ios.step3'],
        noteKey: 'pwa.ios.note',
    },
    {
        number: '02',
        titleKey: 'pwa.android.title',
        stepKeys: ['pwa.android.step1', 'pwa.android.step2', 'pwa.android.step3'],
        noteKey: 'pwa.android.note',
    },
    {
        number: '03',
        titleKey: 'pwa.desktop.title',
        stepKeys: ['pwa.desktop.step1', 'pwa.desktop.step2', 'pwa.desktop.step3'],
        noteKey: 'pwa.desktop.note',
    },
] as const satisfies readonly {
    number: string
    titleKey: TranslationKey
    stepKeys: readonly TranslationKey[]
    noteKey: TranslationKey
}[]

export const PwaGuide: FC = () => {
    const { locale, t } = useI18n()

    const handleLocaleChange = (nextLocale: Locale) => {
        if (nextLocale === locale) {
            return
        }

        window.location.assign(localizedPath(nextLocale, '/pwa'))
    }

    return (
        <div className='flex min-h-dvh flex-col'>
            <header className='sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md'>
                <div className='mx-auto flex h-12 w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-4 wide-flush-left wide-flush-right'>
                    <BrandMark href={LOCALE_PATH[locale]} />

                    <div className='flex shrink-0 items-center gap-1'>
                        <LanguageSwitcher onLocaleChange={handleLocaleChange} />
                        <GitHubLink label={t('header.repository')} />
                        <a
                            href={LOCALE_PATH[locale]}
                            aria-label={t('pwa.open')}
                            className='inline-flex h-7 items-center gap-1.5 rounded-[2px] border border-border px-2 text-[10px] font-medium transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-scan'>
                            <ScanLine className='size-3' />
                            <span className='hidden sm:inline'>{t('pwa.open')}</span>
                        </a>
                    </div>
                </div>
            </header>

            <main className='mx-auto flex w-full max-w-[1600px] flex-1 flex-col border-x border-border'>
                <section className='grid gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-8 lg:py-14'>
                    <div>
                        <p className='text-[9px] font-medium tracking-[0.16em] text-muted-foreground uppercase'>{t('pwa.eyebrow')}</p>
                        <h1 className='mt-3 max-w-[18ch] text-[2rem] leading-[1.02] font-medium tracking-[-0.045em] sm:text-5xl lg:text-[2.8rem]'>
                            {t('pwa.title')}
                        </h1>
                        <p className='mt-5 max-w-[52ch] text-[13px] leading-6 text-muted-foreground'>{t('pwa.intro')}</p>
                        <div className='mt-6 flex flex-wrap items-center gap-4'>
                            <a
                                href={LOCALE_PATH[locale]}
                                className='inline-flex h-9 items-center gap-2 border border-foreground bg-foreground px-4 text-[11px] font-medium text-background transition-opacity hover:opacity-80'>
                                <ScanLine className='size-3.5' />
                                {t('pwa.open')}
                            </a>
                            <span className='text-[10px] text-muted-foreground'>{t('seo.updated')}</span>
                        </div>
                    </div>

                    <div className='flex justify-center lg:justify-end'>
                        <Image
                            src='/screenshots/home-mobile.png'
                            alt={t('pwa.screenshotAlt')}
                            width={195}
                            height={422}
                            unoptimized
                            className='h-auto w-[195px] border border-border bg-background'
                        />
                    </div>
                </section>

                <section aria-labelledby='install-title' className='border-t border-border'>
                    <div className='px-4 py-10 sm:px-6 lg:px-8'>
                        <h2 id='install-title' className='text-[10px] font-medium tracking-[0.16em] uppercase'>
                            {t('pwa.installTitle')}
                        </h2>
                        <div className='mt-6 grid gap-8 lg:grid-cols-3'>
                            {INSTALL_CARDS.map((card) => (
                                <article key={card.titleKey} className='border-t border-border pt-4'>
                                    <span className='font-mono text-[9px] text-scan'>{card.number}</span>
                                    <h3 className='mt-2 text-sm font-medium'>{t(card.titleKey)}</h3>
                                    <ol className='mt-3 space-y-2'>
                                        {card.stepKeys.map((stepKey, index) => (
                                            <li key={stepKey} className='flex gap-2 text-[11px] leading-5 text-muted-foreground'>
                                                <span className='font-mono text-[9px] text-scan'>{index + 1}</span>
                                                <span>{t(stepKey)}</span>
                                            </li>
                                        ))}
                                    </ol>
                                    <p className='mt-3 text-[10px] leading-4 text-muted-foreground'>{t(card.noteKey)}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className='border-t border-border'>
                    <div className='grid gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8'>
                        <article>
                            <h2 className='text-sm font-medium'>{t('pwa.offline.title')}</h2>
                            <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t('pwa.offline.body')}</p>
                        </article>
                        <article>
                            <h2 className='text-sm font-medium'>{t('pwa.privacy.title')}</h2>
                            <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t('pwa.privacy.body')}</p>
                        </article>
                    </div>
                </section>

                <div className='border-t border-border px-4 py-8 sm:px-6 lg:px-8'>
                    <h2 className='text-sm font-medium'>{t('pwa.photos.title')}</h2>
                    <p className='mt-2 max-w-[70ch] text-[11px] leading-5 text-muted-foreground'>{t('pwa.photos.body')}</p>
                    <p className='mt-4 text-[10px] leading-5 text-muted-foreground'>{t('pwa.note')}</p>
                    <a
                        href={LOCALE_PATH[locale]}
                        className='mt-4 inline-flex items-center gap-1.5 text-[10px] tracking-[0.08em] text-muted-foreground uppercase transition-colors hover:text-foreground'>
                        <ArrowLeft className='size-3' />
                        {t('pwa.back')}
                    </a>
                </div>
            </main>
        </div>
    )
}
