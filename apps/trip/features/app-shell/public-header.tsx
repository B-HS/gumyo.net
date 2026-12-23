import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC, ReactNode } from 'react'
import { SITE_NAME } from '@/shared/constant/site'

type PublicHeaderProps = {
    actions: ReactNode
}

export const PublicHeader: FC<PublicHeaderProps> = ({ actions }) => {
    const t = useTranslations('common')

    return (
        <header className='sticky top-0 z-50 h-header-mobile w-full border-b border-border bg-background md:h-header'>
            <div className='mx-auto flex h-full w-full max-w-7xl items-stretch justify-between gap-4 ps-4'>
                <Link className='flex shrink-0 items-center text-sm font-semibold tracking-tight' href='/'>
                    {SITE_NAME}
                </Link>
                <nav className='flex items-stretch gap-px bg-seam ps-px' aria-label={t('nav.mainMenu')}>
                    {actions}
                </nav>
            </div>
        </header>
    )
}
