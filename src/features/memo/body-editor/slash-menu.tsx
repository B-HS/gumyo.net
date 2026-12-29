'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { BLOCK_COMMANDS, findBlockCommands } from '@features/memo/body-editor/block-commands.constant'
import { CursorMenu, type CursorQuery, type KeyHandler } from '@features/memo/body-editor/cursor-menu'
import { readSlashQuery } from '@features/memo/body-editor/cursor-query'

type SlashMenuProps = { editor: Editor; keyHandlerRef: RefObject<KeyHandler | null> }

/** The blocks to choose from after a slash. */
export const SlashMenu: FC<SlashMenuProps> = ({ editor, keyHandlerRef }) => {
    const t = useTranslations('memo')

    const listItems = (text: string) =>
        findBlockCommands(text).map(({ id, group, Icon, mark }) => ({
            id,
            label: t(`blockName.${id}`),
            Icon,
            mark,
            group: text === '' ? t(group === 'text' ? 'blockGroupText' : 'blockGroupInsert') : undefined,
        }))

    const handleSelect = (commandId: string, { from, to }: CursorQuery) =>
        BLOCK_COMMANDS.find(({ id }) => id === commandId)
            ?.apply(editor.chain().focus().deleteRange({ from, to }))
            .run()

    return (
        <CursorMenu
            editor={editor}
            label={t('blockMenu')}
            keyHandlerRef={keyHandlerRef}
            readQuery={readSlashQuery}
            listItems={listItems}
            onSelect={handleSelect}
        />
    )
}
