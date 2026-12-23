'use client'

import Link from 'next/link'
import { useAuth } from '@shared/provider/auth-provider'
import { BrandMark } from '@shared/ui/brand-mark'
import { LocaleDropdown } from '@/features/header/locale-dropdown'
import { ThemeCycleButton } from '@/features/header/theme-cycle-button'
import { UserDropdown } from '@/features/header/user-dropdown'

const UTILITY_CELL_CLASS = 'border-s border-border data-[state=open]:bg-muted/60'

const AppHeader = () => {
    const { user, isLoading } = useAuth()

    const renderAccountCell = () => {
        if (isLoading) return <span aria-hidden='true' className={`w-10 ${UTILITY_CELL_CLASS}`} />
        if (user) return <UserDropdown className={UTILITY_CELL_CLASS} />
        return <LocaleDropdown className={UTILITY_CELL_CLASS} />
    }

    return (
        <header
            data-sticky-chrome='header'
            className='sticky top-0 z-30 flex h-header-mobile shrink-0 items-stretch justify-between border-b border-border bg-sidebar md:h-header'>
            <Link
                href='/'
                className='inline-flex h-full shrink-0 items-center gap-2 border-e border-border px-3 text-xs leading-none font-semibold tracking-tight text-foreground transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring md:w-rail'>
                <BrandMark />
            </Link>
            <div className='flex h-full shrink-0 items-stretch'>
                <ThemeCycleButton className={UTILITY_CELL_CLASS} />
                {renderAccountCell()}
            </div>
        </header>
    )
}

export { AppHeader }
