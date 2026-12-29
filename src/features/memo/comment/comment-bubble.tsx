'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { MessageSquarePlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { readThreadPlace } from '@features/memo/comment/thread-place'

/** A button below the chosen text, for those who may talk about it but have no toolbar to change it. */
export const CommentBubble: FC<{ editor: Editor; onRequest: (place: ThreadPlace) => void }> = ({ editor, onRequest }) => {
    const t = useTranslations('memo')
    const place = useEditorState({
        editor,
        selector: ({ editor: { state, view } }) => {
            const { empty, to } = state.selection
            if (empty) return null
            const { left, bottom } = view.coordsAtPos(to)
            const frame = view.dom.getBoundingClientRect()
            return { left: left - frame.left, top: bottom - frame.top }
        },
    })

    if (place === null || editor.isEditable) return null

    return (
        <Button
            type='button'
            variant='outline'
            size='sm'
            data-slot='comment-bubble'
            style={{ insetInlineStart: `min(${place.left}px, 100% - 7rem)`, top: `${place.top + 4}px` }}
            className='absolute z-10 bg-popover shadow-lg print:hidden'
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onRequest(readThreadPlace(editor))}>
            <MessageSquarePlus aria-hidden='true' />
            {t('comment.add')}
        </Button>
    )
}
