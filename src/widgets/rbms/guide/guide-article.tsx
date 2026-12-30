import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { Link } from '@shared/i18n/navigation'
import { LOGIN_PATH, SETTINGS_PATH, SIGNUP_PATH } from '@shared/rbms/constants/route'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import type { GuideSection } from '@widgets/rbms/guide/guide-sections'

type GuideArticleProps = { sections: readonly GuideSection[]; advancedSections: readonly GuideSection[] }

const LINK_CLASS = 'underline underline-offset-2'

const GuideSectionBlock: FC<{ section: GuideSection }> = ({ section: { id, title, body, steps, rows, code } }) => (
    <section id={id} aria-labelledby={`${id}-title`} className='flex scroll-mt-3 flex-col gap-2'>
        <h2 id={`${id}-title`} className='text-base font-semibold tracking-tight'>
            {title}
        </h2>
        <p className='text-muted-foreground'>{body}</p>
        {steps ? (
            <ol className='flex list-decimal flex-col gap-1 pl-5 text-muted-foreground'>
                {steps.map((step) => (
                    <li key={step}>{step}</li>
                ))}
            </ol>
        ) : null}
        {rows ? (
            <dl className='flex flex-col border border-border text-xs leading-5'>
                {rows.map(({ label, description }) => (
                    <div key={label} className='flex flex-col gap-0.5 border-b border-border p-2 last:border-b-0 sm:flex-row sm:gap-3'>
                        <dt className='shrink-0 font-mono text-foreground sm:w-52'>{label}</dt>
                        <dd className='min-w-0 text-muted-foreground'>{description}</dd>
                    </div>
                ))}
            </dl>
        ) : null}
        {code ? (
            <ScrollFrame orientation='horizontal' role='region' tabIndex={0} aria-labelledby={`${id}-title`} className='bg-muted'>
                <pre className='w-max min-w-full p-3 font-mono text-xs text-foreground'>{code}</pre>
            </ScrollFrame>
        ) : null}
    </section>
)

export const GuideArticle: FC<GuideArticleProps> = ({ sections, advancedSections }) => {
    const t = useTranslations('browse.guide')

    return (
        <article className='flex w-full max-w-3xl flex-col gap-8 p-3 pb-12 text-sm leading-6 wrap-anywhere break-keep'>
            <p className='text-muted-foreground'>{t('intro')}</p>
            {sections.map((section) => (
                <GuideSectionBlock key={section.id} section={section} />
            ))}
            <Typography variant='micro' className='border-t border-border pt-3'>
                {t('advancedLabel')}
            </Typography>
            {advancedSections.map((section) => (
                <GuideSectionBlock key={section.id} section={section} />
            ))}
            <nav aria-label={t('nextSteps.label')} className='flex flex-wrap gap-4'>
                <Link href={SIGNUP_PATH} className={LINK_CLASS}>
                    {t('nextSteps.signup')}
                </Link>
                <Link href={LOGIN_PATH} className={LINK_CLASS}>
                    {t('nextSteps.login')}
                </Link>
                <Link href={SETTINGS_PATH} className={LINK_CLASS}>
                    {t('nextSteps.apiToken')}
                </Link>
            </nav>
        </article>
    )
}
