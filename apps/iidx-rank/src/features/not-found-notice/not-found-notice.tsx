'use client'
import { type FC, useSyncExternalStore } from 'react'
import Link from 'next/link'
import type { Locale } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { routing } from '@shared/i18n/routing'
import { PageNotice } from '@features/page-notice/page-notice'

type NotFoundNoticeProps = {
    statusLabel: string
    notices: { locale: Locale; title: string; description: string; homeLabel: string; homeHref: string }[]
}

const subscribeToNothing = () => () => undefined

const readServerLocale = () => null

const readPathnameLocale = () =>
    routing.locales.find((locale) => window.location.pathname === `/${locale}` || window.location.pathname.startsWith(`/${locale}/`)) ??
    routing.defaultLocale

export const NotFoundNotice: FC<NotFoundNoticeProps> = ({ statusLabel, notices }) => {
    const pathnameLocale = useSyncExternalStore(subscribeToNothing, readPathnameLocale, readServerLocale)

    return (
        <PageNotice title={statusLabel}>
            <ul className='grid gap-6'>
                {notices
                    .filter((notice) => pathnameLocale === null || notice.locale === pathnameLocale)
                    .map((notice) => (
                        <li key={notice.locale} lang={notice.locale} className='grid justify-items-center gap-2'>
                            <p className='text-sm font-medium'>{notice.title}</p>
                            <p className='text-xs leading-relaxed text-muted-foreground'>{notice.description}</p>
                            <Button variant='outline' size='sm' asChild>
                                <Link href={notice.homeHref}>{notice.homeLabel}</Link>
                            </Button>
                        </li>
                    ))}
            </ul>
        </PageNotice>
    )
}
