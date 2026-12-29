'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { FileText, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { isDatabase } from '@entities/memo/page/page-tree'
import { getPageHref } from '@entities/memo/page/page-href'
import { useEmbeddedDatabase } from '@features/memo/embedded-database/embedded-database-context'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useSyncedPlace } from '@features/memo/synced-block/synced-place'

const CARD_CLASS = 'flex min-h-8 max-w-full items-center gap-2 border border-border bg-card px-3 py-1.5 text-xs leading-5'

/** A block that leads to another page. It shows the views of a database when it has some. */
export const PageCard: FC<NodeViewProps> = ({ node: { attrs } }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()
    const place = useSyncedPlace()
    const renderDatabase = useEmbeddedDatabase()

    const { id: blockId, pageId }: Record<string, unknown> = attrs
    const page = typeof pageId === 'string' ? pages.get(pageId) : undefined
    const Icon = page !== undefined && isDatabase(page) ? Table2 : FileText
    const content = (
        <>
            <Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
            <span className='min-w-0 wrap-anywhere'>{page === undefined ? t('memoUnknownTitle') : getName(page)}</span>
        </>
    )
    const link =
        page === undefined ? (
            <div className={`${CARD_CLASS} text-muted-foreground`}>{content}</div>
        ) : (
            <MemoLink
                href={getPageHref(page, { type: 'all' })}
                className={`${CARD_CLASS} hover:bg-muted/60 focus-visible:outline-1 focus-visible:outline-ring`}>
                {content}
            </MemoLink>
        )
    const canShowViews =
        renderDatabase !== null && place !== null && page !== undefined && isDatabase(page) && page.trashedAt === null && typeof blockId === 'string'

    return (
        <NodeViewWrapper data-block-id={blockId} contentEditable={false} className='flex min-w-0 py-0.5'>
            {canShowViews ? renderDatabase({ pageId: place.pageId, blockId, database: page, isEditable: place.isEditable, fallback: link }) : link}
        </NodeViewWrapper>
    )
}
