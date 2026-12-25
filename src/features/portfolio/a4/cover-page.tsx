import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { Project } from '@entities/portfolio/project/project.schema'
import { A4Sheet } from '@features/portfolio/a4/a4-sheet'
import { CoverProjectList } from '@features/portfolio/a4/cover-project-list'
import { OWNER } from '@shared/constants/site'
import type { PortfolioLocale } from '@shared/portfolio/constants/site'

export type CoverPageProps = { locale: PortfolioLocale; products: readonly Project[]; toys: readonly Project[] }

const COVER_SLUG = '__cover__'
const OWNER_INITIALS = 'HB'

export const CoverPage: FC<CoverPageProps> = ({ locale, products, toys }) => {
    const t = useTranslations()

    return (
        <A4Sheet slug={COVER_SLUG} className='justify-between gap-6'>
            <header className='flex flex-col gap-2'>
                <p className='font-mono text-xs tracking-[0.4em] text-muted-foreground uppercase'>{t('cover.eyebrow')}</p>
                <h1 className='text-6xl leading-none font-medium tracking-tight'>{OWNER.name}</h1>
                <p className='text-sm text-muted-foreground'>
                    {t('site.ownerName')} · {t('cover.role')}
                </p>
            </header>
            <div className='grid flex-1 grid-cols-1 gap-x-10 gap-y-6 text-sm leading-relaxed sm:grid-cols-2'>
                <CoverProjectList title={t('home.product')} projects={products} locale={locale} />
                <CoverProjectList title={t('home.toy')} projects={toys} locale={locale} />
            </div>
            <footer className='font-mono text-xs tracking-[0.25em] text-muted-foreground uppercase'>{OWNER_INITIALS}</footer>
        </A4Sheet>
    )
}
