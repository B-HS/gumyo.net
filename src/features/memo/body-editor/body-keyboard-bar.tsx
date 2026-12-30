'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { ArrowDown, ArrowUp, IndentDecrease, IndentIncrease, Keyboard, ListChecks, MessageSquarePlus, Paperclip, Type } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Toolbar } from 'radix-ui'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { isInSynced } from '@features/memo/body-editor/block-units'
import { INSERT_COMMANDS, type InsertKind } from '@features/memo/attachment/insert-kind'
import { findNeighbor, findSelectedUnit } from '@features/memo/body-editor/block-units'
import { moveSelectedUnit, runBlockCommand } from '@features/memo/body-editor/body-shortcuts'
import { LinkPopover } from '@features/memo/body-editor/link-popover'
import { TableMenu } from '@features/memo/body-editor/table-menu'
import { TextToolsMenu } from '@features/memo/body-editor/text-tools-menu'
import { useBlockStyle } from '@features/memo/body-editor/use-block-style'
import { StylePopover } from '@features/memo/body-style/style-popover'
import { readThreadPlace } from '@features/memo/comment/thread-place'
import { useKeyboardInset } from '@shared/hooks/use-keyboard-inset'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarStrip } from '@shared/ui/bar-strip'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

type BodyKeyboardBarProps = {
    editor: Editor
    isLinkOpen: boolean
    onLinkOpenChange: (isOpen: boolean) => void
    onInsertRequest: (kind: InsertKind) => void
    onCommentRequest?: (place: ThreadPlace) => void
}

const CELL_CLASS = 'w-12 min-w-12 flex-1 first:border-s-0'
const ITEM_TYPES = ['taskItem', 'listItem'] as const

const findItemType = (editor: Editor) => ITEM_TYPES.find((type) => editor.isActive(type))

/** The bar above the keyboard of a phone. It takes the place of the bottom bar while the text has the focus, and keeps the focus there. */
export const BodyKeyboardBar: FC<BodyKeyboardBarProps> = ({ editor, isLinkOpen, onLinkOpenChange, onInsertRequest, onCommentRequest }) => {
    const t = useTranslations('memo')
    const inset = useKeyboardInset()
    const { style, options } = useBlockStyle(editor)
    const { isFocused, isTask, canIndent, canOutdent, canMoveUp, canMoveDown } = useEditorState({
        editor,
        selector: ({ editor: current }) => {
            const type = findItemType(current)
            const unit = findSelectedUnit(current.state)
            const canMove = (step: -1 | 1) => unit !== null && findNeighbor(current.state.doc, unit.pos, step) !== null
            return {
                isFocused: current.isFocused,
                isTask: current.isActive('taskList'),
                canIndent: type !== undefined && current.can().sinkListItem(type),
                canOutdent: type !== undefined && current.can().liftListItem(type),
                canMoveUp: canMove(-1),
                canMoveDown: canMove(1),
            }
        },
    })

    if (!editor.isEditable || !(isFocused || isLinkOpen)) return null

    const indent = () => {
        const type = findItemType(editor)
        if (type !== undefined) editor.chain().focus().sinkListItem(type).run()
    }
    const outdent = () => {
        const type = findItemType(editor)
        if (type !== undefined) editor.chain().focus().liftListItem(type).run()
    }

    return (
        <Toolbar.Root
            aria-label={t('toolbar')}
            data-slot='body-keyboard-bar'
            onMouseDown={(event) => event.preventDefault()}
            style={{ bottom: `${inset}px` }}
            className='sticky z-30 flex h-sub-bar shrink-0 items-stretch border-t border-border bg-card md:hidden'>
            <BarStrip className='flex-1'>
                <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                        <BarIconButton label={t('blockStyle')} hasTooltip={false} className={CELL_CLASS}>
                            <Type aria-hidden='true' />
                        </BarIconButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' side='top' onCloseAutoFocus={(event) => event.preventDefault()}>
                        <RadioMenuGroup
                            aria-label={t('blockStyle')}
                            value={style}
                            options={options}
                            onChange={(id) => void runBlockCommand(editor, id)}
                        />
                    </DropdownMenuContent>
                </DropdownMenu>
                <BarIconButton
                    label={t('format.taskList')}
                    hasTooltip={false}
                    isActive={isTask}
                    className={CELL_CLASS}
                    onClick={() => editor.chain().focus().toggleTaskList().run()}>
                    <ListChecks aria-hidden='true' />
                </BarIconButton>
                <StylePopover editor={editor} className={cn(CELL_CLASS, 'border-s border-e-0')} keepsFocus />
                <TableMenu editor={editor} className={cn(CELL_CLASS, 'border-s border-e-0')} />
                <LinkPopover editor={editor} isOpen={isLinkOpen} onOpenChange={onLinkOpenChange} className={CELL_CLASS} />
                <ActionMenu
                    trigger={
                        <BarIconButton label={t('insertMenu')} hasTooltip={false} className={CELL_CLASS}>
                            <Paperclip aria-hidden='true' />
                        </BarIconButton>
                    }
                    align='center'
                    side='top'
                    items={INSERT_COMMANDS.filter(({ id }) => id !== 'database' || !isInSynced(editor.state.selection.$from)).map(({ id, Icon }) => ({
                        key: id,
                        label: t(`blockName.${id}`),
                        icon: <Icon />,
                        onSelect: () => onInsertRequest(id),
                    }))}
                />
                {onCommentRequest === undefined ? null : (
                    <BarIconButton
                        label={t('comment.add')}
                        hasTooltip={false}
                        className={CELL_CLASS}
                        onClick={() => onCommentRequest(readThreadPlace(editor))}>
                        <MessageSquarePlus aria-hidden='true' />
                    </BarIconButton>
                )}
                <TextToolsMenu editor={editor} className={cn(CELL_CLASS, 'border-s border-e-0')} />
                <BarIconButton label={t('outdent')} hasTooltip={false} disabled={!canOutdent} className={CELL_CLASS} onClick={outdent}>
                    <IndentDecrease aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('indent')} hasTooltip={false} disabled={!canIndent} className={CELL_CLASS} onClick={indent}>
                    <IndentIncrease aria-hidden='true' />
                </BarIconButton>
                <BarIconButton
                    label={t('blockMoveUp')}
                    hasTooltip={false}
                    disabled={!canMoveUp}
                    className={CELL_CLASS}
                    onClick={() => moveSelectedUnit(editor, -1)}>
                    <ArrowUp aria-hidden='true' />
                </BarIconButton>
                <BarIconButton
                    label={t('blockMoveDown')}
                    hasTooltip={false}
                    disabled={!canMoveDown}
                    className={CELL_CLASS}
                    onClick={() => moveSelectedUnit(editor, 1)}>
                    <ArrowDown aria-hidden='true' />
                </BarIconButton>
            </BarStrip>
            <BarIconButton label={t('keyboardClose')} hasTooltip={false} isWide onClick={() => editor.commands.blur()}>
                <Keyboard aria-hidden='true' />
            </BarIconButton>
        </Toolbar.Root>
    )
}
