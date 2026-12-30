'use client'

import { type AnyExtension, type Editor, isMarkActive, type JSONContent } from '@tiptap/core'
import { Collaboration } from '@tiptap/extension-collaboration'
import { Placeholder } from '@tiptap/extensions'
import type { EditorState } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { useEditor } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type RefObject, useEffect, useEffectEvent, useState } from 'react'
import type { XmlFragment } from 'yjs'
import type { MathResults } from '@entities/memo/settings/settings.schema'
import { readButtonId } from '@entities/memo/automation/button-link'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { readTransferredFiles } from '@features/memo/attachment/dropped-files'
import { useInsertFiles } from '@features/memo/attachment/use-insert-files'
import { useButtons } from '@features/memo/automation/buttons-context'
import { readButtonAt, readButtonBlock, RunningButtons, showRunning } from '@features/memo/automation/running-buttons'
import { MathInput } from '@features/memo/math/math-input'
import { CodeColors } from '@features/memo/code/code-colors'
import { createBodyOwner } from '@features/memo/body-editor/body-owner'
import { BlockIds } from '@features/memo/body-editor/block-ids'
import { BlockSelection } from '@features/memo/body-editor/block-selection'
import { BodyShortcuts } from '@features/memo/body-editor/body-shortcuts'
import type { KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import { ChecklistOrder, sortChecklists } from '@features/memo/body-editor/checklist-order'
import { MarkdownPaste } from '@features/memo/body-editor/markdown-paste'
import { PastedAddresses } from '@features/memo/body-editor/pasted-address'
import { chooseWriting, WritingChoicesExtension } from '@features/memo/body-editor/writing-choices'
import { TagInput } from '@features/memo/body-editor/tag-input'
import { Tabs } from '@features/memo/body-layout/tabs'
import { ThreadMarks } from '@features/memo/comment/thread-marks'
import { DetectedParts } from '@features/memo/detected/detected-parts'
import { FindMatches } from '@features/memo/find/find-matches'
import { readThreadPlace } from '@features/memo/comment/thread-place'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { PeerCursors } from '@features/memo/presence/peer-cursors'
import { chooseResults, createCalculationExtension } from '@features/memo/calculation/calculation-extension'
import { createEventChannel } from '@features/rich-text/create-event-channel'
import { cn } from '@sharpening/core/lib/cn'

type BodyEditorOptions = {
    /** The memo that the text belongs to. */
    pageId: string
    /** Read once, like the extensions and the content. What is written goes into it. */
    fragment: XmlFragment
    createExtensions: () => AnyExtension[]
    /** What the document is before the fragment fills it. */
    content?: JSONContent
    label: string
    className?: string
    isEditable: boolean
    /** Shows what a sum comes to behind its `=`. */
    mathResults: MathResults
    /** The menus at the cursor get the keys before the text does. */
    keyHandlerRefs: readonly RefObject<KeyHandler | null>[]
    /** `true` while the user composes a character. What comes from elsewhere has to wait then. */
    onHoldChange: (isHeld: boolean) => void
    onFocus: (editor: Editor) => void
    onLinkRequest: () => void
    onCommentRequest?: (place: ThreadPlace) => void
}

type ButtonClick = { view: EditorView; pos: number; automationId: string }

type FileTransfer = { files: readonly File[]; droppedAt: number | null }

const LINK_KEY = 'k'
const COMMENT_KEY = 'm'
const EDITOR_CLASS = 'memo-body outline-none'

/** The shortcut of links only means a link on chosen letters or on a link. Otherwise it opens the search. */
const isLinkActive = (state: EditorState) => isMarkActive(state, 'link')

/** An editor on a part of a shared body: a whole memo, or a synced block of one. */
export const useBodyEditor = ({
    pageId,
    fragment,
    createExtensions,
    content,
    label,
    className,
    isEditable,
    mathResults,
    keyHandlerRefs,
    onHoldChange,
    onFocus,
    onLinkRequest,
    onCommentRequest,
}: BodyEditorOptions) => {
    const t = useTranslations('memo')
    const insertFiles = useInsertFiles()
    const { press, running } = useButtons()
    const requestLink = useEffectEvent(onLinkRequest)
    const requestComment = useEffectEvent((place: ThreadPlace) => onCommentRequest?.(place))
    const changeHold = useEffectEvent(onHoldChange)
    const takeFocus = useEffectEvent(onFocus)

    const pressButton = useEffectEvent(({ state }: EditorView, pos: number, automationId: string) =>
        press({ automationId, pageId, rowId: null, block: readButtonBlock(state, pos) }),
    )

    const { settings } = useMemoState()
    const { sortsCheckedItems, detectsTags } = settings
    const { shortcuts = 'notes' } = settings.client

    const [holds] = useState(() => createEventChannel<boolean>())
    const [transfers] = useState(() => createEventChannel<FileTransfer>())
    const [buttonPresses] = useState(() => createEventChannel<ButtonClick>())
    const [commentRequests] = useState(() => createEventChannel<ThreadPlace>())
    const [linkRequests] = useState(() => createEventChannel<void>())
    const [extensions] = useState(() => [
        ...createExtensions(),
        Collaboration.configure({ fragment }),
        createBodyOwner(pageId),
        BlockIds,
        WritingChoicesExtension,
        BlockSelection,
        BodyShortcuts,
        TagInput,
        Tabs,
        ChecklistOrder,
        ThreadMarks,
        FindMatches,
        PastedAddresses,
        MarkdownPaste,
        DetectedParts,
        MathInput,
        CodeColors,
        PeerCursors,
        RunningButtons,
        createCalculationExtension({ moveNumber: t('moveNumber') }),
        Placeholder.configure({ placeholder: t('bodyPlaceholder') }),
    ])

    const editor = useEditor({
        extensions,
        content,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editable: isEditable,
        enableContentCheck: true,
        onContentError: ({ error }) => console.error('[memo] 편집기가 모르는 내용이 본문에 있다', error),
        editorProps: {
            attributes: { 'role': 'textbox', 'aria-multiline': 'true', 'aria-label': label, 'class': cn(EDITOR_CLASS, className) },
            handleKeyDown: (view, event) => {
                if (keyHandlerRefs.some(({ current }) => current?.(event) === true)) return true
                if ((event.metaKey || event.ctrlKey) && event.shiftKey && !event.altKey && event.key.toLowerCase() === COMMENT_KEY) {
                    commentRequests.emit(readThreadPlace(view))
                    return true
                }
                const automationId = event.key === 'Enter' && (event.metaKey || event.ctrlKey) ? readButtonAt(view.state) : null
                if (automationId !== null) {
                    buttonPresses.emit({ view, pos: view.state.selection.from, automationId })
                    return true
                }
                const isLinkShortcut =
                    (event.metaKey || event.ctrlKey) &&
                    !event.shiftKey &&
                    !event.altKey &&
                    event.key.toLowerCase() === LINK_KEY &&
                    (!view.state.selection.empty || isLinkActive(view.state))
                if (isLinkShortcut) linkRequests.emit()
                return isLinkShortcut
            },
            handleClick: (view, pos, event) => {
                const link = event.target instanceof Element ? event.target.closest('a[href]') : null
                const href = link?.getAttribute('href')
                if (!href) return false
                const automationId = readButtonId(href)
                if (automationId !== null) {
                    buttonPresses.emit({ view, pos, automationId })
                    return true
                }
                if (view.editable && !event.metaKey && !event.ctrlKey) return false
                openBodyLink(href)
                return true
            },
            handlePaste: (_view, event) => {
                const files = readTransferredFiles(event.clipboardData)
                if (files.length > 0) transfers.emit({ files, droppedAt: null })
                return files.length > 0
            },
            handleDrop: (view, event, _slice, isMoved) => {
                const files = isMoved ? [] : readTransferredFiles(event.dataTransfer)
                if (files.length === 0) return false
                transfers.emit({ files, droppedAt: view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null })
                return true
            },
            handleDOMEvents: {
                compositionstart: () => holds.emit(true),
                compositionend: () => holds.emit(false),
            },
        },
    })

    const addFiles = useEffectEvent(({ files, droppedAt }: FileTransfer) => {
        if (editor?.isEditable === true) void insertFiles(editor, files, droppedAt)
    })

    useEffect(() => buttonPresses.subscribe(({ view, pos, automationId }) => pressButton(view, pos, automationId)), [buttonPresses])

    useEffect(() => {
        if (editor !== null) showRunning(editor, running)
    }, [editor, running])

    useEffect(() => transfers.subscribe((transfer) => addFiles(transfer)), [transfers])

    useEffect(() => linkRequests.subscribe(() => requestLink()), [linkRequests])

    useEffect(() => commentRequests.subscribe((place) => requestComment(place)), [commentRequests])

    useEffect(() => holds.subscribe((isHeld) => changeHold(isHeld)), [holds])

    useEffect(() => {
        if (editor === null) return
        const handleFocus = () => takeFocus(editor)
        editor.on('focus', handleFocus)
        return () => {
            editor.off('focus', handleFocus)
        }
    }, [editor])

    useEffect(() => {
        editor?.setEditable(isEditable, false)
    }, [editor, isEditable])

    useEffect(() => {
        if (editor !== null) chooseResults(editor, mathResults)
    }, [editor, mathResults])

    useEffect(() => {
        if (editor !== null) sortChecklists(editor, sortsCheckedItems)
    }, [editor, sortsCheckedItems])

    useEffect(() => {
        if (editor !== null) chooseWriting(editor, { detectsTags, shortcuts })
    }, [editor, detectsTags, shortcuts])

    return editor
}
