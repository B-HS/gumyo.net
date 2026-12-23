'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { FC } from 'react'
import { VENDOR_LABEL, VENDOR_ORDER } from '@lib/constants'

const LINKS = [
    { href: '/vendor/report/daily', label: '일일 리포트' },
    { href: '/vendor/report/weekly', label: '주간 리포트' },
    ...VENDOR_ORDER.map((vendor) => ({ href: `/vendor/${vendor}`, label: VENDOR_LABEL[vendor] })),
]

export const VendorSidebar: FC = () => {
    const pathname = usePathname()

    return (
        <nav
            aria-label='기업'
            className='flex shrink-0 overflow-x-auto overflow-y-hidden border-b border-border bg-sidebar text-sidebar-foreground max-lg:h-sub-bar lg:w-44 lg:flex-col lg:overflow-visible lg:border-e lg:border-b-0'>
            {LINKS.map(({ href, label }) => (
                <Link
                    key={href}
                    href={href}
                    aria-current={pathname === href ? 'page' : undefined}
                    className='flex shrink-0 items-center px-3 text-xs font-medium whitespace-nowrap transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset aria-[current]:bg-sidebar-accent aria-[current]:font-semibold aria-[current]:text-sidebar-accent-foreground max-lg:h-full lg:h-9'>
                    {label}
                </Link>
            ))}
        </nav>
    )
}
