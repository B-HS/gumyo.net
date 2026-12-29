'use client'

import { type Editor, isMarkActive } from '@tiptap/core'
import { Collaboration } from '@tiptap/extension-collaboration'
import type { EditorState } from '@tiptap/pm/state'
import { Placeholder } from '@tiptap/extensions'
import { EditorContent, ReactNodeViewRenderer, useEditor } from '@tiptap/react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Doc } from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { BlockHandle } from '@features/memo/body-editor/block-handle'
import { BlockIds } from '@features/memo/body-editor/block-ids'
import { BodyCard } from '@features/memo/body-editor/body-card'
import { BodyInline } from '@features/memo/body-editor/body-inline'
import { BodyShortcuts } from '@features/memo/body-editor/body-shortcuts'
import { addBodyViews } from '@features/memo/body-editor/body-views'
import { createFoldExtension } from '@features/memo/body-editor/fold-extension'
import { openBodyLink } from '@features/memo/body-editor/open-body-link'
import type { KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { SlashMenu } from '@features/memo/body-editor/slash-menu'
import { TagInput } from '@features/memo/body-editor/tag-input'
import { TagMenu } from '@features/memo/body-editor/tag-menu'
import { BODY_CARD_NODES, BODY_INLINE_NODES } from '@features/memo/body-schema/body-nodes'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'
import { createEventChannel } from '@features/rich-text/create-event-channel'

type BodyEditorProps = {
    /** Read once. Give another document another `key`. */
    document: Doc
    label: string
    isEditable: boolean
    /** The toolbars stand elsewhere on the screen, so they get the editor from here. */
    onEditorChange: (editor: Editor | null) => void
    /** `true` while the user composes a character. What comes from elsewhere has to wait then. */
    onHoldChange: (isHeld: boolean) => void
    onLinkRequest: () => void
}

const CARD_NAMES: readonly string[] = BODY_CARD_NODES.map(({ name }) => name)
const INLINE_NAMES: readonly string[] = BODY_INLINE_NODES.map(({ name }) => name)
const LINK_KEY = 'k'
const EDITOR_CLASS = 'memo-body min-h-24 outline-none'

/** The shortcut of links only means a link on chosen letters or on a link. Otherwise it opens the search. */
const isLinkActive = (state: EditorState) => isMarkActive(state, 'link')

/** The text of a memo. What is written goes into the shared document, which the store of the memos keeps and sends. */
export const BodyEditor: FC<BodyEditorProps> = ({ document, label, isEditable, onEditorChange, onHoldChange, onLinkRequest }) => {
    const frameRef = useRef<HTMLDivElement>(null)
    const slashKeyRef = useRef<KeyHandler | null>(null)
    const tagKeyRef = useRef<KeyHandler | null>(null)

    const t = useTranslations('memo')
    const requestLink = useEffectEvent(onLinkRequest)
    const changeHold = useEffectEvent(onHoldChange)
    const changeEditor = useEffectEvent(onEditorChange)

    const [holds] = useState(() => createEventChannel<boolean>())
    const [linkRequests] = useState(() => createEventChannel<void>())
    const [extensions] = useState(() => [
        ...addBodyViews(BODY_SCHEMA_EXTENSIONS, {
            getCheckbox: (text) => t('checked', { text: text || t('checkedEmpty') }),
            getFold: (text, isFolded) => t(isFolded ? 'foldOpen' : 'foldClose', { text: text || t('blockName.heading1') }),
            getDetails: (isOpen) => t(isOpen ? 'detailsClose' : 'detailsOpen'),
            card: ReactNodeViewRenderer(BodyCard),
            cardNames: CARD_NAMES,
            inline: ReactNodeViewRenderer(BodyInline),
            inlineNames: INLINE_NAMES,
        }),
        Collaboration.configure({ fragment: document.getXmlFragment(BODY_FIELD) }),
        BlockIds,
        BodyShortcuts,
        TagInput,
        createFoldExtension(),
        Placeholder.configure({ placeholder: t('bodyPlaceholder') }),
    ])

    const editor = useEditor({
        extensions,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editable: isEditable,
        enableContentCheck: true,
        onContentError: ({ error }) => console.error('[memo] 편집기가 모르는 내용이 본문에 있다', error),
        editorProps: {
            attributes: { 'role': 'textbox', 'aria-multiline': 'true', 'aria-label': label, 'class': EDITOR_CLASS },
            handleKeyDown: (view, event) => {
                if ([slashKeyRef, tagKeyRef].some(({ current }) => current?.(event) === true)) return true
                const isLinkShortcut =
                    (event.metaKey || event.ctrlKey) &&
                    !event.shiftKey &&
                    !event.altKey &&
                    event.key.toLowerCase() === LINK_KEY &&
                    (!view.state.selection.empty || isLinkActive(view.state))
                if (isLinkShortcut) linkRequests.emit()
                return isLinkShortcut
            },
            handleClick: (view, _pos, event) => {
                const link = event.target instanceof Element ? event.target.closest('a[href]') : null
                const href = link?.getAttribute('href')
                if (!href || (view.editable && !event.metaKey && !event.ctrlKey)) return false
                openBodyLink(href)
                return true
            },
            handleDOMEvents: {
                compositionstart: () => holds.emit(true),
                compositionend: () => holds.emit(false),
            },
        },
    })

    useEffect(() => linkRequests.subscribe(() => requestLink()), [linkRequests])

    useEffect(() => holds.subscribe((isHeld) => changeHold(isHeld)), [holds])

    useEffect(() => {
        changeEditor(editor)
        return () => changeEditor(null)
    }, [editor])

    useEffect(() => {
        editor?.setEditable(isEditable, false)
    }, [editor, isEditable])

    if (editor === null) return null

    return (
        <div ref={frameRef} data-slot='body-editor' className='relative md:-ms-8 md:ps-8'>
            <div className='relative'>
                <EditorContent editor={editor} />
                <SlashMenu editor={editor} keyHandlerRef={slashKeyRef} />
                <TagMenu editor={editor} keyHandlerRef={tagKeyRef} />
            </div>
            <BlockHandle editor={editor} frameRef={frameRef} />
        </div>
    )
}
