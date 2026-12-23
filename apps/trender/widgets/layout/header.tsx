'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { FC } from 'react'
import { BarLink } from '@features/common/bar-link'
import { ThemeChanger } from '@features/theme/theme-changer'
import { AuthNav } from '@widgets/layout/auth-nav'

const NAVS = [
    { href: '/article', label: '기사' },
    { href: '/vendor', label: '기업' },
    { href: '/report', label: '리포트' },
] as const

export const LayoutHeader: FC = () => {
    const pathname = usePathname()

    return (
        <header
            data-sticky-chrome='header'
            className='sticky top-0 z-30 flex h-header-mobile shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-b border-border bg-background md:h-header'>
            <Link href='/' className='flex shrink-0 items-center border-e border-border px-3 text-sm font-semibold tracking-tight'>
                Trender
            </Link>
            <nav aria-label='주 메뉴' className='flex shrink-0'>
                {NAVS.map(({ href, label }) => (
                    <BarLink key={href} href={href} isActive={pathname.startsWith(href)}>
                        {label}
                    </BarLink>
                ))}
            </nav>
            <div className='ms-auto flex shrink-0 border-s border-border [&>*+*]:border-s [&>*]:border-border'>
                <AuthNav />
                <ThemeChanger />
            </div>
        </header>
    )
}
