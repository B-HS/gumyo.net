'use client'

import type { ChainedCommands, Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, Fragment } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { runBlockCommand } from '@features/memo/body-editor/body-shortcuts'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

type TableMenuProps = { editor: Editor; className?: string }

const TABLE_ACTIONS = [
    { id: 'rowBefore', apply: (chain: ChainedCommands) => chain.addRowBefore() },
    { id: 'rowAfter', apply: (chain: ChainedCommands) => chain.addRowAfter() },
    { id: 'columnBefore', apply: (chain: ChainedCommands) => chain.addColumnBefore() },
    { id: 'columnAfter', apply: (chain: ChainedCommands) => chain.addColumnAfter() },
    { id: 'headerRow', apply: (chain: ChainedCommands) => chain.toggleHeaderRow() },
    { id: 'headerColumn', apply: (chain: ChainedCommands) => chain.toggleHeaderColumn() },
    { id: 'mergeOrSplit', apply: (chain: ChainedCommands) => chain.mergeOrSplit() },
    { id: 'deleteRow', apply: (chain: ChainedCommands) => chain.deleteRow() },
    { id: 'deleteColumn', apply: (chain: ChainedCommands) => chain.deleteColumn() },
    { id: 'deleteTable', apply: (chain: ChainedCommands) => chain.deleteTable() },
] as const

const FIRST_DELETE_ID = 'deleteRow'

/** Puts a table into the text, and changes the one that the cursor is in. */
export const TableMenu: FC<TableMenuProps> = ({ editor, className }) => {
    const t = useTranslations('memo')
    const { isInTable, canInsert, allowedIds } = useEditorState({
        editor,
        selector: ({ editor: current }) => {
            const isInside = current.isActive('table')
            return {
                isInTable: isInside,
                canInsert: current.isEditable && current.can().insertTable(),
                allowedIds: isInside ? TABLE_ACTIONS.filter(({ apply }) => apply(current.can().chain()).run()).map(({ id }) => id) : [],
            }
        },
    })

    const icon = <Table2 aria-hidden='true' />
    if (!isInTable)
        return (
            <EditorToolbarButton
                label={t('blockName.table')}
                disabled={!canInsert}
                className={className}
                onClick={() => void runBlockCommand(editor, 'table')}>
                {icon}
            </EditorToolbarButton>
        )

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <EditorToolbarButton label={t('blockName.table')} isActive disabled={!editor.isEditable} className={className}>
                    {icon}
                </EditorToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' onCloseAutoFocus={(event) => event.preventDefault()}>
                {TABLE_ACTIONS.map(({ id, apply }) => (
                    <Fragment key={id}>
                        {id === FIRST_DELETE_ID ? <DropdownMenuSeparator /> : null}
                        <DropdownMenuItem
                            disabled={!allowedIds.includes(id)}
                            onSelect={() => apply(editor.chain().focus()).run()}
                            className={id.startsWith('delete') ? 'text-destructive focus:text-destructive' : undefined}>
                            {t(`tableAction.${id}`)}
                        </DropdownMenuItem>
                    </Fragment>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
