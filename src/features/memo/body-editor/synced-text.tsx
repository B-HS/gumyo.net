'use client'

import type { Editor } from '@tiptap/core'
import { EditorContent } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useRef } from 'react'
import { createSyncedExtensions } from '@features/memo/body-editor/create-synced-extensions'
import type { KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { SlashMenu } from '@features/memo/body-editor/slash-menu'
import { TagMenu } from '@features/memo/body-editor/tag-menu'
import { useBodyEditor } from '@features/memo/body-editor/use-body-editor'
import type { InsertKind } from '@features/memo/attachment/insert-kind'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { SyncedPlaceContext, type SyncedTextOptions } from '@features/memo/synced-block/synced-place'
import { SYNCED_BLOCK } from '@entities/memo/body/synced-block'

type SyncedTextProps = SyncedTextOptions & {
    showsResults: boolean
    onEditorChange: (editor: Editor | null) => void
    onLinkRequest: () => void
    onInsertRequest: (kind: InsertKind) => void
}

/** The text of an original where a copy of it stands. What is written here goes into the memo of the original. */
export const SyncedText: FC<SyncedTextProps> = ({
    block,
    sourcePageId,
    label,
    isEditable,
    showsResults,
    onEditorChange,
    onLinkRequest,
    onInsertRequest,
}) => {
    const slashKeyRef = useRef<KeyHandler | null>(null)
    const tagKeyRef = useRef<KeyHandler | null>(null)

    const t = useTranslations('memo')
    const { bodies } = useMemoStore()
    const changeEditor = useEffectEvent(onEditorChange)

    const editor = useBodyEditor({
        pageId: sourcePageId,
        fragment: block,
        createExtensions: () => createSyncedExtensions(t),
        content: { type: SYNCED_BLOCK, attrs: block.getAttributes() },
        label,
        isEditable,
        showsResults,
        keyHandlerRefs: [slashKeyRef, tagKeyRef],
        onHoldChange: (isHeld) => bodies.setHeld(sourcePageId, isHeld),
        onFocus: onEditorChange,
        onLinkRequest,
    })

    useEffect(() => () => changeEditor(null), [])

    if (editor === null) return null

    return (
        <SyncedPlaceContext value={null}>
            <div data-slot='synced-text' className='relative'>
                <EditorContent editor={editor} />
                <SlashMenu editor={editor} keyHandlerRef={slashKeyRef} onInsertRequest={onInsertRequest} />
                <TagMenu editor={editor} keyHandlerRef={tagKeyRef} />
            </div>
        </SyncedPlaceContext>
    )
}
