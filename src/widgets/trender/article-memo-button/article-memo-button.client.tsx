'use client'

import { NotebookPen } from 'lucide-react'
import dynamic from 'next/dynamic'
import { type FC, useState } from 'react'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import { useCanUseMemo } from '@features/memo-clip/use-can-use-memo'
import { BarButton } from '@shared/ui/bar-button'

const MemoClipDialog = dynamic(async () => (await import('@features/memo-clip/memo-clip-dialog.client')).MemoClipDialog, { ssr: false })

/** Collects an article as a memo. Only those who have the memo app see it. */
export const ArticleMemoButton: FC<{ article: Pick<ArticleListItem, 'id' | 'title'> }> = ({ article: { id, title } }) => {
    const [isOpen, setIsOpen] = useState(false)
    const canUseMemo = useCanUseMemo()

    if (!canUseMemo) return null

    return (
        <>
            <BarButton label='메모로 보내기' icon={<NotebookPen />} isCollapsible aria-haspopup='dialog' onClick={() => setIsOpen(true)} />
            {isOpen ? (
                <MemoClipDialog source={{ target: { kind: 'article', articleId: id }, title }} locale='ko' onClose={() => setIsOpen(false)} />
            ) : null}
        </>
    )
}
