'use client'

import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, Fragment } from 'react'
import { getPageHref } from '@entities/memo/page/page-href'
import { listWayUp } from '@entities/memo/page/page-tree'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useSyncedPlace } from '@features/memo/synced-block/synced-place'

/** Where the memo is, from the outermost folder to the memo itself. */
export const BreadcrumbBlock: FC = () => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const place = useSyncedPlace()

    const way = place === null ? [] : listWayUp(pages, place.pageId).toReversed()
    if (way.length === 0) return <p className='py-0.5 text-xs leading-5 text-muted-foreground'>{t('blockName.breadcrumb')}</p>

    return (
        <nav
            aria-label={t('blockName.breadcrumb')}
            className='flex min-w-0 flex-wrap items-center gap-1 py-0.5 text-xs leading-5 text-muted-foreground'>
            {way.map((page, index) => (
                <Fragment key={page.id}>
                    {index === 0 ? null : <ChevronRight aria-hidden='true' className='size-3 shrink-0' />}
                    {index === way.length - 1 ? (
                        <span aria-current='page' className='min-w-0 wrap-anywhere text-foreground'>
                            {getName(page)}
                        </span>
                    ) : (
                        <MemoLink href={getPageHref(page, { type: 'all' })} className='min-w-0 wrap-anywhere hover:text-foreground'>
                            {getName(page)}
                        </MemoLink>
                    )}
                </Fragment>
            ))}
        </nav>
    )
}
