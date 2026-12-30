'use client'

import { useQuery } from '@tanstack/react-query'
import { ChevronRight, FileText } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { type Backlink, BACKLINK_LIMIT, backlinksQueryOptions } from '@entities/memo/backlink/backlink.query'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { createBlockHref } from '@shared/memo/lib/memo-route'

const STALE_MS = 30_000

/** The memos that point to this one, below its text. They are asked for when the user opens the list, so that reading a memo costs the hub nothing more. */
export const PageBacklinks: FC<{ page: MemoPage }> = ({ page }) => {
    const [isOpen, setIsOpen] = useState(false)

    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const { data, isError, isFetching, refetch } = useQuery({ ...backlinksQueryOptions(page.id), enabled: isOpen, staleTime: STALE_MS })

    const renderText = () => {
        if (isError)
            return (
                <p role='alert' className='flex items-center gap-2 px-3 py-2 text-xs leading-5 text-muted-foreground'>
                    {t('backlink.failed')}
                    <Button type='button' size='xs' variant='outline' onClick={() => void refetch()}>
                        {t('retry')}
                    </Button>
                </p>
            )
        if (data === undefined) return null
        if (data.length === 0) return <p className='px-3 py-2 text-xs leading-5 text-muted-foreground'>{t('backlink.none')}</p>
        return null
    }

    const renderLink = ({ pageId, title, blockId, text }: Backlink, index: number) => {
        const other = pages.get(pageId)
        return (
            <li key={`${pageId}:${blockId}:${index}`} className='border-t border-border first:border-t-0'>
                <MemoLink
                    href={createBlockHref(pageId, blockId)}
                    className='flex min-w-0 items-start gap-2 px-3 py-2 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    <FileText aria-hidden='true' className='mt-0.75 size-3.5 shrink-0 text-muted-foreground' />
                    <span className='flex min-w-0 flex-col gap-0.5'>
                        <span className='truncate text-xs leading-5 font-medium'>
                            {other === undefined ? title || t('nameless') : getName(other)}
                        </span>
                        {text === '' ? null : <span className='line-clamp-2 text-2xs leading-4 text-muted-foreground'>{text}</span>}
                    </span>
                </MemoLink>
            </li>
        )
    }

    return (
        <section aria-label={t('backlink.title')} data-slot='page-backlinks' className='border border-border print:hidden'>
            <button
                type='button'
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
                className='flex h-8 w-full items-center gap-1.5 px-3 text-start text-2xs text-muted-foreground outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <ChevronRight aria-hidden='true' className={cn('size-3.5 shrink-0 transition-transform', isOpen && 'rotate-90')} />
                <span className='leading-normal'>{t('backlink.title')}</span>
                {data === undefined ? null : (
                    <span className='font-mono tabular-nums'>{data.length === BACKLINK_LIMIT ? `${BACKLINK_LIMIT}+` : data.length}</span>
                )}
                {isOpen && isFetching && data === undefined ? <Spinner className='ms-auto size-3.5' /> : null}
            </button>
            {isOpen ? (
                <div className='border-t border-border bg-card empty:hidden'>
                    {renderText()}
                    {data === undefined || data.length === 0 ? null : <ul>{data.map(renderLink)}</ul>}
                </div>
            ) : null}
        </section>
    )
}
