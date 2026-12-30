'use client'

import type { JSONContent } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { createViewedExtensions } from '@features/memo/body-editor/create-viewed-extensions'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import { SyncedText } from '@features/memo/body-editor/synced-text'
import { type SyncedPlace, SyncedPlaceContext } from '@features/memo/synced-block/synced-place'

type SlideTextProps = {
    pageId: string
    /** Read once. Give another slide another `key`. */
    blocks: readonly JSONContent[]
    label: string
}

const doNothing = () => undefined

/** One part of a memo as those who listen see it. It is only read. */
export const SlideText: FC<SlideTextProps> = ({ pageId, blocks, label }) => {
    const t = useTranslations('memo')
    const [extensions] = useState(() => createViewedExtensions(t))

    const editor = useEditor({
        extensions,
        content: { type: 'doc', content: [...blocks] },
        editable: false,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editorProps: {
            attributes: { 'role': 'document', 'aria-label': label, 'class': 'memo-body outline-none' },
            handleClick: (_view, _pos, event) => {
                const href = event.target instanceof Element ? event.target.closest('a[href]')?.getAttribute('href') : null
                if (!href) return false
                openBodyLink(href)
                return true
            },
        },
    })

    const place: SyncedPlace = {
        pageId,
        isEditable: false,
        renderText: ({ block, ...options }) => (
            <SyncedText
                block={block}
                {...options}
                isEditable={false}
                mathResults='off'
                onEditorChange={doNothing}
                onLinkRequest={doNothing}
                onInsertRequest={doNothing}
            />
        ),
    }

    return (
        <SyncedPlaceContext value={place}>
            <EditorContent editor={editor} data-slot='slide-text' />
        </SyncedPlaceContext>
    )
}
