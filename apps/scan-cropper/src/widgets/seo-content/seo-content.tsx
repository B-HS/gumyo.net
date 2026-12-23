'use client'

import type { FC } from 'react'
import type { TranslationKey } from '@shared/i18n/messages/en'
import { useI18n } from '@shared/i18n/use-i18n'
import { AUTHOR_EMAIL } from '@shared/seo/site'

const STEPS = [
    { number: '01', titleKey: 'seo.step1.title', bodyKey: 'seo.step1.body' },
    { number: '02', titleKey: 'seo.step2.title', bodyKey: 'seo.step2.body' },
    { number: '03', titleKey: 'seo.step3.title', bodyKey: 'seo.step3.body' },
    { number: '04', titleKey: 'seo.step4.title', bodyKey: 'seo.step4.body' },
] as const satisfies readonly { number: string; titleKey: TranslationKey; bodyKey: TranslationKey }[]

const DETAILS = [
    { titleKey: 'seo.detail1.title', bodyKey: 'seo.detail1.body' },
    { titleKey: 'seo.detail2.title', bodyKey: 'seo.detail2.body' },
    { titleKey: 'seo.detail3.title', bodyKey: 'seo.detail3.body' },
] as const satisfies readonly { titleKey: TranslationKey; bodyKey: TranslationKey }[]

export const SeoContent: FC = () => {
    const { t } = useI18n()

    return (
        <section aria-labelledby='about-title' className='border-t border-border'>
            <div className='mx-auto grid w-full max-w-[1600px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:px-8 lg:py-16'>
                <div>
                    <p className='text-[9px] font-medium tracking-[0.16em] text-muted-foreground uppercase'>{t('seo.howItWorks')}</p>
                    <h2 id='about-title' className='mt-3 max-w-[24ch] text-2xl leading-tight font-medium tracking-[-0.035em] sm:text-3xl'>
                        {t('seo.heading')}
                    </h2>
                    <p className='mt-5 max-w-[54ch] text-[13px] leading-6 text-muted-foreground'>{t('seo.intro')}</p>
                    <p className='mt-3 max-w-[54ch] text-[13px] leading-6 text-muted-foreground'>{t('seo.introSecondary')}</p>
                    <p className='mt-5 text-[10px] leading-5 text-muted-foreground'>
                        {t('seo.byline')} ·{' '}
                        <a
                            href={`mailto:${AUTHOR_EMAIL}`}
                            className='text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground'>
                            {AUTHOR_EMAIL}
                        </a>{' '}
                        · {t('seo.updated')}
                    </p>
                </div>

                <div className='grid gap-x-8 gap-y-6 sm:grid-cols-2'>
                    {STEPS.map((step) => (
                        <article key={step.titleKey} className='border-t border-border pt-3'>
                            <span className='font-mono text-[9px] text-scan'>{step.number}</span>
                            <h3 className='mt-2 text-sm font-medium'>{t(step.titleKey)}</h3>
                            <p className='mt-1.5 text-[11px] leading-5 text-muted-foreground'>{t(step.bodyKey)}</p>
                        </article>
                    ))}
                </div>
            </div>

            <div className='border-t border-border'>
                <div className='mx-auto grid w-full max-w-[1600px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8'>
                    {DETAILS.map((detail) => (
                        <article key={detail.titleKey}>
                            <h3 className='text-[11px] font-medium tracking-[0.02em]'>{t(detail.titleKey)}</h3>
                            <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t(detail.bodyKey)}</p>
                        </article>
                    ))}
                </div>
            </div>

            <div className='border-t border-border'>
                <div className='mx-auto grid w-full max-w-[1600px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8'>
                    <article>
                        <h3 className='text-sm font-medium'>{t('seo.whyTitle')}</h3>
                        <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t('seo.whyBody')}</p>
                    </article>
                    <article>
                        <h3 className='text-sm font-medium'>{t('seo.tipsTitle')}</h3>
                        <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t('seo.tipsBody')}</p>
                        <h3 className='mt-6 text-[11px] font-medium tracking-[0.02em]'>{t('seo.formatsTitle')}</h3>
                        <p className='mt-2 text-[11px] leading-5 text-muted-foreground'>{t('seo.formatsBody')}</p>
                        <p className='mt-4 text-[10px] leading-5 text-muted-foreground'>
                            {t('seo.contact')}{' '}
                            <a
                                href={`mailto:${AUTHOR_EMAIL}`}
                                className='text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground'>
                                {AUTHOR_EMAIL}
                            </a>
                        </p>
                    </article>
                </div>
            </div>
        </section>
    )
}
