import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { Link } from '@shared/portfolio/i18n/navigation'

const LINK_CLASS = 'transition-colors hover:text-foreground'

/** Row above and below a project: a link to the index, and at the end the children or a link to the top of the page. */
export const ProjectNav: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations('project')

    return (
        <div className='flex items-center justify-between px-4 font-mono text-xs tracking-wider text-muted-foreground uppercase sm:px-6 print:hidden'>
            <Link href='/' className={LINK_CLASS}>
                ← {t('backToIndex')}
            </Link>
            {children ?? (
                <a href='#top' className={LINK_CLASS}>
                    {t('backToTop')} ↑
                </a>
            )}
        </div>
    )
}
