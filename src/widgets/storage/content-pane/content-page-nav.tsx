'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PAGE_NAV_TEXT } from '@shared/constants/page-nav-text'
import type { Locale } from '@shared/i18n/locale'
import { PageNav } from '@shared/ui/page-nav'

type ContentPageNavProps = { page: number; totalPages: number; total: number; onPageChange: (page: number) => void }

export const ContentPageNav: FC<ContentPageNavProps> = ({ page, totalPages, total, onPageChange }) => {
    const t = useTranslations()
    const locale = useLocale() as Locale

    return (
        <PageNav
            page={page}
            totalPages={totalPages}
            hasEdgeLinks
            onPageChange={onPageChange}
            labels={PAGE_NAV_TEXT[locale]}
            leading={
                <p className='min-w-0 truncate text-2xs text-muted-foreground'>
                    {t.rich('fileTotal', {
                        count: total,
                        num: (chunks) => <span className='font-mono text-foreground tabular-nums'>{chunks}</span>,
                    })}
                </p>
            }
        />
    )
}
