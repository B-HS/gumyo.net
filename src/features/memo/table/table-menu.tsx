'use client'

import type { Editor } from '@tiptap/core'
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
import { LINE_MOVES, TABLE_ACTIONS } from '@features/memo/table/table-actions.constant'
import { canMoveLine, canTurnIntoTable, moveLine, readTable, turnTableIntoText, turnTextIntoTable } from '@features/memo/table/table-lines'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

type TableMenuProps = { editor: Editor; className?: string }

const FIRST_HEADER_ID = 'headerRow'
const FIRST_DELETE_ID = 'deleteRow'

/** Puts a table into the text, or makes one of the chosen lines, and changes the one that the cursor is in. */
export const TableMenu: FC<TableMenuProps> = ({ editor, className }) => {
    const t = useTranslations('memo')
    const { isInTable, canInsert, isOfText, allowedIds } = useEditorState({
        editor,
        selector: ({ editor: current }) => {
            const place = readTable(current.state)
            const actions = place === null ? [] : TABLE_ACTIONS.filter(({ apply }) => apply(current.can().chain()).run())
            const moves =
                place === null ? [] : LINE_MOVES.filter(({ line, step }) => canMoveLine(place, line, place[line].index, place[line].index + step))
            return {
                isInTable: place !== null,
                canInsert: current.isEditable && current.can().insertTable(),
                isOfText: canTurnIntoTable(current.state),
                allowedIds: [...actions, ...moves].map(({ id }): string => id),
            }
        },
    })

    const move = ({ line, step }: (typeof LINE_MOVES)[number]) => {
        const index = readTable(editor.state)?.[line].index
        if (index === undefined) return
        moveLine(editor, line, index, index + step)
        editor.commands.focus()
    }

    const icon = <Table2 aria-hidden='true' />
    if (!isInTable)
        return (
            <EditorToolbarButton
                label={t(isOfText ? 'tableAction.fromText' : 'blockName.table')}
                disabled={!canInsert && !isOfText}
                className={className}
                onClick={() => void (isOfText ? turnTextIntoTable(editor) : runBlockCommand(editor, 'table'))}>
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
                        {id === FIRST_HEADER_ID ? (
                            <>
                                <DropdownMenuSeparator />
                                {LINE_MOVES.map((lineMove) => (
                                    <DropdownMenuItem key={lineMove.id} disabled={!allowedIds.includes(lineMove.id)} onSelect={() => move(lineMove)}>
                                        {t(`tableAction.${lineMove.id}`)}
                                    </DropdownMenuItem>
                                ))}
                                <DropdownMenuSeparator />
                            </>
                        ) : null}
                        {id === FIRST_DELETE_ID ? (
                            <>
                                <DropdownMenuItem onSelect={() => turnTableIntoText(editor)}>{t('tableAction.toText')}</DropdownMenuItem>
                                <DropdownMenuSeparator />
                            </>
                        ) : null}
                        <DropdownMenuItem
                            disabled={!allowedIds.includes(id)}
                            onSelect={() => apply(editor.chain().focus()).run()}
                            className={id.startsWith('delete') ? DESTRUCTIVE_MENU_ITEM_CLASS : undefined}>
                            {t(`tableAction.${id}`)}
                        </DropdownMenuItem>
                    </Fragment>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
