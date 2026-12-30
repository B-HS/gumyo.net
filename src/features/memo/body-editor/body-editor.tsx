'use client'

import type { Editor } from '@tiptap/core'
import { EditorContent } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useRef } from 'react'
import type { Doc } from 'yjs'
import type { MathResults } from '@entities/memo/settings/settings.schema'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import type { InsertKind } from '@features/memo/attachment/insert-kind'
import { BlockHandle } from '@features/memo/body-editor/block-handle'
import { createFoldExtension } from '@features/memo/body-editor/fold-extension'
import { createViewedExtensions } from '@features/memo/body-editor/create-viewed-extensions'
import type { KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { MentionMenu } from '@features/memo/body-editor/mention-menu'
import { AddressMenu } from '@features/memo/body-editor/address-menu'
import { PageMenu } from '@features/memo/body-editor/page-menu'
import { SlashMenu } from '@features/memo/body-editor/slash-menu'
import { SyncedText } from '@features/memo/body-editor/synced-text'
import { TagMenu } from '@features/memo/body-editor/tag-menu'
import { useBodyEditor } from '@features/memo/body-editor/use-body-editor'
import { CommentBubble } from '@features/memo/comment/comment-bubble'
import { type MarkedThreads, showThreads, showThreadText } from '@features/memo/comment/thread-marks'
import { DetectedMenu } from '@features/memo/detected/detected-menu'
import { readTextCursor, showPeers } from '@features/memo/presence/peer-cursors'
import type { ShownPeer } from '@features/memo/presence/use-peers'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { TableGrips } from '@features/memo/table/table-grips'
import { type SyncedPlace, SyncedPlaceContext } from '@features/memo/synced-block/synced-place'

type BodyEditorProps = {
    pageId: string
    /** Read once. Give another document another `key`. */
    document: Doc
    label: string
    isEditable: boolean
    /** Shows what a sum comes to behind its `=`. */
    mathResults: MathResults
    /** The toolbars stand elsewhere on the screen, so they get the editor from here. */
    onEditorChange: (editor: Editor | null) => void
    /** The editor of the synced block that the cursor is in, whose text belongs to another memo. `null` when it leaves. */
    onSyncedEditorChange: (editor: Editor | null) => void
    /** `true` while the user composes a character. What comes from elsewhere has to wait then. */
    onHoldChange: (isHeld: boolean) => void
    onLinkRequest: () => void
    /** Asks for something to put into the text. It comes straight from a press or a key. */
    onInsertRequest: (kind: InsertKind) => void
    /** Wants to put blocks into another memo. Missing where the hub cannot read the text. */
    onMoveRequest?: (blockIds: readonly string[]) => void
    /** Wants an event on a day that the text names. */
    onEventRequest?: (day: string) => void
    /** Wants to say something about a part of the text. Missing for those who may not. */
    onCommentRequest?: (place: ThreadPlace) => void
    /** Who can be called with an `@`. */
    people: readonly MemoPerson[]
    /** The conversations about parts of the text. */
    marked: MarkedThreads | null
    /** The others on the page, whose cursors stand in the text. */
    peers: readonly ShownPeer[]
}

const MOVING_EVENTS = ['selectionUpdate', 'focus', 'blur'] as const
/** The editor takes the character over shortly after its end. */
const COMPOSITION_END_MS = 60
const NO_THREADS: MarkedThreads['threads'] = []

/** The text of a memo. What is written goes into the shared document, which the store of the memos keeps and sends. */
export const BodyEditor: FC<BodyEditorProps> = ({
    pageId,
    document,
    label,
    isEditable,
    mathResults,
    onEditorChange,
    onSyncedEditorChange,
    onHoldChange,
    onLinkRequest,
    onInsertRequest,
    onEventRequest,
    onMoveRequest,
    onCommentRequest,
    people,
    marked,
    peers,
}) => {
    const frameRef = useRef<HTMLDivElement>(null)
    const slashKeyRef = useRef<KeyHandler | null>(null)
    const tagKeyRef = useRef<KeyHandler | null>(null)
    const mentionKeyRef = useRef<KeyHandler | null>(null)
    const pageKeyRef = useRef<KeyHandler | null>(null)
    const addressKeyRef = useRef<KeyHandler | null>(null)

    const t = useTranslations('memo')
    const { presence } = useMemoStore()
    const changeEditor = useEffectEvent(onEditorChange)

    const editor = useBodyEditor({
        pageId,
        fragment: document.getXmlFragment(BODY_FIELD),
        createExtensions: () => [...createViewedExtensions(t), createFoldExtension()],
        label,
        className: 'min-h-24',
        isEditable,
        mathResults,
        keyHandlerRefs: [slashKeyRef, tagKeyRef, mentionKeyRef, pageKeyRef, addressKeyRef],
        onHoldChange,
        onFocus: () => onSyncedEditorChange(null),
        onLinkRequest,
        onCommentRequest,
    })

    const place: SyncedPlace = {
        pageId,
        isEditable,
        renderText: ({ block, ...options }) => (
            <SyncedText
                key={`${block._item?.id.client}:${block._item?.id.clock}`}
                block={block}
                {...options}
                mathResults={mathResults}
                onEditorChange={onSyncedEditorChange}
                onLinkRequest={onLinkRequest}
                onInsertRequest={onInsertRequest}
            />
        ),
    }

    useEffect(() => {
        changeEditor(editor)
        return () => changeEditor(null)
    }, [editor])

    const { threads = NO_THREADS, activeId = null, draft = null } = marked ?? {}
    const hasActive = threads.some(({ id }) => id === activeId)

    useEffect(() => {
        if (editor !== null) showThreads(editor, { threads, activeId, draft })
    }, [editor, threads, activeId, draft])

    useEffect(() => {
        if (editor !== null && activeId !== null && hasActive) showThreadText(editor, activeId)
    }, [editor, activeId, hasActive])

    useEffect(() => {
        if (editor === null) return
        const { view } = editor
        if (!view.composing) {
            showPeers(editor, peers)
            return
        }
        /** A change beside a character that is being composed would break it off. */
        const timer = { id: 0 }
        const handleEnd = () => {
            timer.id = window.setTimeout(() => showPeers(editor, peers), COMPOSITION_END_MS)
        }
        view.dom.addEventListener('compositionend', handleEnd, { once: true })
        return () => {
            view.dom.removeEventListener('compositionend', handleEnd)
            window.clearTimeout(timer.id)
        }
    }, [editor, peers])

    useEffect(() => {
        if (editor === null) return
        const stopShowing = presence.showCursor(pageId, () => readTextCursor(editor))
        const handleMove = () => presence.move(pageId)
        MOVING_EVENTS.forEach((name) => editor.on(name, handleMove))
        return () => {
            MOVING_EVENTS.forEach((name) => editor.off(name, handleMove))
            stopShowing()
        }
    }, [editor, pageId, presence])

    if (editor === null) return null

    return (
        <SyncedPlaceContext value={place}>
            <div ref={frameRef} data-slot='body-editor' className='relative md:-ms-8 md:ps-8'>
                <div className='relative'>
                    <EditorContent editor={editor} />
                    <SlashMenu editor={editor} keyHandlerRef={slashKeyRef} onInsertRequest={onInsertRequest} />
                    <TagMenu editor={editor} keyHandlerRef={tagKeyRef} />
                    <MentionMenu editor={editor} pageId={pageId} people={people} keyHandlerRef={mentionKeyRef} />
                    <PageMenu editor={editor} pageId={pageId} keyHandlerRef={pageKeyRef} />
                    <AddressMenu editor={editor} keyHandlerRef={addressKeyRef} />
                    <TableGrips editor={editor} />
                    <DetectedMenu editor={editor} onEventRequest={onEventRequest} />
                    {onCommentRequest === undefined || isEditable ? null : <CommentBubble editor={editor} onRequest={onCommentRequest} />}
                </div>
                <BlockHandle editor={editor} frameRef={frameRef} onCommentRequest={onCommentRequest} onMoveRequest={onMoveRequest} />
            </div>
        </SyncedPlaceContext>
    )
}
