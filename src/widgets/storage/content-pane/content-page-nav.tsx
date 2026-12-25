'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { PageNav } from '@shared/ui/page-nav'

type ContentPageNavProps = { page: number; totalPages: number; total: number; onPageChange: (page: number) => void }

const FIRST_PAGE = 1
const PAGE_PLACEHOLDER = '{page}'

export const ContentPageNav: FC<ContentPageNavProps> = ({ page, totalPages, total, onPageChange }) => {
    const t = useTranslations()

    return (
        <PageNav
            page={page}
            totalPages={totalPages}
            hasEdgeLinks
            onPageChange={onPageChange}
            labels={{
                nav: t('ui.pagination'),
                first: t('pageNumberLabel', { page: FIRST_PAGE }),
                previous: t('previousPageLabel'),
                previousShort: t('previousPage'),
                next: t('nextPageLabel'),
                nextShort: t('nextPage'),
                last: t('pageNumberLabel', { page: totalPages }),
                page: t('pageNumberLabel', { page: PAGE_PLACEHOLDER }),
            }}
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
