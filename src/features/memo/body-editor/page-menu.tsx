'use client'

import type { Editor } from '@tiptap/core'
import { FilePlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { findFolderOf } from '@entities/memo/page/page-tree'
import { CursorMenu, type CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { readPageQuery } from '@features/memo/body-editor/cursor-query'
import { insertPageMention, usePageChoices } from '@features/memo/body-editor/use-page-choices'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import type { KeyHandler } from '@shared/ui/typing-menu'

type PageMenuProps = {
    editor: Editor
    /** The memo that the text belongs to. */
    pageId: string
    keyHandlerRef: RefObject<KeyHandler | null>
}

const LIMIT = 8
const NEW = 'new'

/** The memos to link to after `[[` or `>>`. A name that no memo has makes a new one beside this. */
export const PageMenu: FC<PageMenuProps> = ({ editor, pageId, keyHandlerRef }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { createMemo } = useMemoCommands()
    const listChoices = usePageChoices(pageId)

    const listItems = (text: string) => {
        const title = text.trim()
        const choices = listChoices({ text, limit: LIMIT })
        const isTaken = choices.some(({ label }) => label.toLowerCase() === title.toLowerCase())
        return title === '' || isTaken ? choices : [...choices, { id: NEW, label: t('mention.newMemo', { title }), Icon: FilePlus }]
    }

    const handleSelect = (id: string, { text, from, to }: CursorQuery) => {
        const page = pages.get(pageId)
        const linkedId = id === NEW ? createMemo(page === undefined ? null : (findFolderOf(pages, page)?.id ?? null), text.trim()) : id
        insertPageMention(editor.chain().focus(), { from, to }, linkedId).run()
    }

    return (
        <CursorMenu
            editor={editor}
            label={t('mention.memos')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readPageQuery}
            listItems={listItems}
            onSelect={handleSelect}
        />
    )
}
