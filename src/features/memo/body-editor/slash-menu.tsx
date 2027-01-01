'use client'

import type { Editor } from '@tiptap/core'
import { useTranslations } from 'next-intl'
import type { FC, RefObject } from 'react'
import { INSERT_COMMANDS, type InsertKind } from '@features/memo/attachment/insert-kind'
import { SYNCED_BLOCK } from '@entities/memo/body/synced-block'
import { isInSynced } from '@features/memo/body-editor/block-units'
import { BLOCK_COMMANDS, findBlockCommands } from '@features/memo/body-editor/block-commands.constant'
import { CursorMenu, type CursorQuery } from '@features/memo/body-editor/cursor-menu'
import { readSlashQuery } from '@features/memo/body-editor/cursor-query'
import type { KeyHandler } from '@shared/ui/typing-menu'

type SlashMenuProps = { editor: Editor; keyHandlerRef: RefObject<KeyHandler | null>; onInsertRequest: (kind: InsertKind) => void }

const COMMANDS = [...BLOCK_COMMANDS, ...INSERT_COMMANDS.map((command) => ({ ...command, group: 'insert' as const, mark: '' }))]

/** These belong to the memo itself, and not to a part of it that other memos show. */
const WHOLE_BODY_COMMANDS: readonly string[] = [SYNCED_BLOCK, 'database', 'button', 'childPage']

/** The blocks to choose from after a slash. */
export const SlashMenu: FC<SlashMenuProps> = ({ editor, keyHandlerRef, onInsertRequest }) => {
    const t = useTranslations('memo')

    const listItems = (text: string) => {
        const isNested = isInSynced(editor.state.selection.$from)
        const commands = COMMANDS.filter(({ id }) => !(isNested && WHOLE_BODY_COMMANDS.includes(id)))
        return findBlockCommands(text, commands).map(({ id, group, Icon, mark }) => ({
            id,
            label: t(`blockName.${id}`),
            Icon,
            mark,
            group: text === '' ? t(group === 'text' ? 'blockGroupText' : 'blockGroupInsert') : undefined,
        }))
    }

    const handleSelect = (commandId: string, { from, to }: CursorQuery) => {
        const chain = editor.chain().focus().deleteRange({ from, to })
        const block = BLOCK_COMMANDS.find(({ id }) => id === commandId)
        if (block !== undefined) {
            block.apply(chain).run()
            return
        }
        const insert = INSERT_COMMANDS.find(({ id }) => id === commandId)
        if (insert === undefined) return
        chain.run()
        onInsertRequest(insert.id)
    }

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
