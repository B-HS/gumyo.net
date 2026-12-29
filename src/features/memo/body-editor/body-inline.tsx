'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { createPageHref } from '@shared/memo/lib/memo-route'

const CODE_CLASS = 'font-mono text-xs'

const listTexts = (...values: readonly unknown[]) => values.filter((value) => typeof value === 'string' && value !== '')

/** A tag, a date, a formula or the name of another memo between the letters of a line. */
export const BodyInline: FC<NodeViewProps> = ({ node: { type, attrs } }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    if (type.name === 'pageMention') {
        const page = typeof attrs.pageId === 'string' ? pages.get(attrs.pageId) : undefined
        return (
            <NodeViewWrapper as='span'>
                {page === undefined ? (
                    <span className='text-muted-foreground'>{t('memoUnknownTitle')}</span>
                ) : (
                    <MemoLink href={createPageHref(page.id, { type: 'all' })} className='underline decoration-border underline-offset-4'>
                        {getName(page)}
                    </MemoLink>
                )}
            </NodeViewWrapper>
        )
    }

    const text = type.name === 'tag' ? `#${String(attrs.name)}` : listTexts(attrs.latex, attrs.from, attrs.to).join(' ~ ')

    return (
        <NodeViewWrapper as='span' className={CODE_CLASS}>
            {text}
        </NodeViewWrapper>
    )
}
