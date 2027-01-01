'use client'

import type { Editor } from '@tiptap/core'
import { Hash, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { listTags } from '@entities/memo/tag/tag-list'
import { isSameTag, isTagName } from '@entities/memo/tag/tag-name'
import { CursorMenu, type CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { readTagQuery } from '@features/memo/body-editor/cursor-query'
import { insertTag } from '@features/memo/body-editor/tag-input'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import type { KeyHandler } from '@shared/ui/typing-menu'

type TagMenuProps = { editor: Editor; keyHandlerRef: RefObject<KeyHandler | null> }

const LIMIT = 8

/** The tags that other memos have, and the new one that is being typed. */
export const TagMenu: FC<TagMenuProps> = ({ editor, keyHandlerRef }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()

    const listItems = (text: string) => {
        const query = text.toLowerCase()
        const tags = listTags(pages).filter(({ name }) => name.toLowerCase().includes(query))
        const sorted = [
            ...tags.filter(({ name }) => name.toLowerCase().startsWith(query)),
            ...tags.filter(({ name }) => !name.toLowerCase().startsWith(query)),
        ]
        const known = sorted.slice(0, LIMIT).map(({ name, count }) => ({ id: name, label: name, Icon: Hash, mark: String(count) }))
        const isNew = isTagName(text) && !tags.some(({ name }) => isSameTag(name, text))
        return isNew ? [...known, { id: text, label: t('tagCreate', { name: text }), Icon: Plus }] : known
    }

    return (
        <CursorMenu
            editor={editor}
            label={t('tags')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readTagQuery}
            listItems={listItems}
            onSelect={(name: string, { from, to }: CursorQuery) => insertTag(editor.chain().focus(), name, { from, to }).run()}
        />
    )
}
