'use client'

import { type NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { BodyTag } from '@features/memo/body-editor/body-tag'
import { MathBlock } from '@features/memo/math/math-block'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { leaveBlock } from '@features/memo/body-editor/insert-unfinished'
import { BodyDate } from '@features/memo/reminder/body-date'
import { createBlockHref } from '@shared/memo/lib/memo-route'

/** A tag, a date, a formula or the name of another memo between the letters of a line. */
export const BodyInline: FC<NodeViewProps> = (props) => {
    const { editor, node, getPos, updateAttributes, deleteNode } = props
    const { type, attrs } = node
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
                    <MemoLink
                        href={createBlockHref(page.id, typeof attrs.blockId === 'string' ? attrs.blockId : null)}
                        className='underline decoration-border underline-offset-4'>
                        {getName(page)}
                    </MemoLink>
                )}
            </NodeViewWrapper>
        )
    }

    if (type.name === 'tag') {
        const name = String(attrs.name)
        const turnIntoText = () => {
            const from = getPos()
            if (from !== undefined)
                editor
                    .chain()
                    .focus()
                    .insertContentAt({ from, to: from + 1 }, { type: 'text', text: `#${name}` })
                    .run()
        }

        return (
            <NodeViewWrapper as='span'>
                <BodyTag name={name} onTextRequest={editor.isEditable ? turnIntoText : undefined} />
            </NodeViewWrapper>
        )
    }

    if (type.name === 'dateMention') return <BodyDate {...props} />

    return (
        <NodeViewWrapper as='span'>
            <MathBlock
                latex={typeof attrs.latex === 'string' ? attrs.latex : ''}
                isBlock={false}
                editor={editor}
                onChange={(latex) => updateAttributes({ latex })}
                onRemove={deleteNode}
                onLeave={() => leaveBlock(editor, getPos)}
            />
        </NodeViewWrapper>
    )
}
