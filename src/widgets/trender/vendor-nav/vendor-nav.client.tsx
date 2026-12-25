'use client'

import Link from 'next/link'
import type { FC } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { REPORT_KIND_OPTIONS } from '@shared/trender/constants/report'
import { VENDOR_LABEL, VENDOR_ORDER } from '@shared/trender/constants/vendor'
import { BarStrip } from '@shared/ui/bar-strip'
import { LinkPending } from '@shared/ui/link-pending'

export type VendorNavProps = { className?: string }

const ITEMS = [
    ...REPORT_KIND_OPTIONS.map(({ value, label }) => ({ href: `/vendor/report/${value}`, label: `${label} 리포트` })),
    ...VENDOR_ORDER.map((vendor) => ({ href: `/vendor/${vendor}`, label: VENDOR_LABEL[vendor] })),
]

/** Menu of the company screens. It is a rail from 1024px, and a 36px strip that scrolls sideways below that. */
export const VendorNav: FC<VendorNavProps> = ({ className }) => {
    const pathname = useSitePathname()

    return (
        <nav aria-label='기업' className={className}>
            <BarStrip className='h-9 border-b border-sidebar-border lg:h-auto lg:flex-col lg:overflow-visible lg:border-b-0'>
                {ITEMS.map(({ href, label }) => (
                    <SidebarNavItem
                        key={href}
                        asChild
                        isActive={pathname === href}
                        className='shrink-0 px-3.5 whitespace-nowrap outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset max-lg:h-full max-lg:w-auto'>
                        <Link href={href} prefetch={false}>
                            {label}
                            <LinkPending />
                        </Link>
                    </SidebarNavItem>
                ))}
            </BarStrip>
        </nav>
    )
}
