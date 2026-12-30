'use client'

import type { ChainedCommands, Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import {
    Bold,
    ChevronDown,
    Code,
    Highlighter,
    Italic,
    List,
    ListChecks,
    ListOrdered,
    type LucideIcon,
    MessageSquarePlus,
    Quote,
    Strikethrough,
    Underline,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { INSERT_COMMANDS, type InsertKind } from '@features/memo/attachment/insert-kind'
import { runBlockCommand } from '@features/memo/body-editor/body-shortcuts'
import { LinkPopover } from '@features/memo/body-editor/link-popover'
import { TableMenu } from '@features/memo/table/table-menu'
import { TextToolsMenu } from '@features/memo/body-editor/text-tools-menu'
import { useBlockStyle } from '@features/memo/body-editor/use-block-style'
import { readMarkerColor } from '@features/memo/body-style/marker-color'
import { StylePopover } from '@features/memo/body-style/style-popover'
import { readThreadPlace } from '@features/memo/comment/thread-place'
import { BarButton } from '@shared/ui/bar-button'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'
import type { ShortcutKbdProps } from '@shared/ui/shortcut-kbd'

type Toggle = {
    id: 'bold' | 'italic' | 'underline' | 'strike' | 'highlight' | 'code' | 'bulletList' | 'orderedList' | 'taskList' | 'blockquote'
    Icon: LucideIcon
    shortcut?: ShortcutKbdProps
    apply: (chain: ChainedCommands) => ChainedCommands
}

type BodyToolbarProps = {
    editor: Editor
    isLinkOpen: boolean
    onLinkOpenChange: (isOpen: boolean) => void
    onInsertRequest: (kind: InsertKind) => void
    /** Missing where nobody may say anything about the text. */
    onCommentRequest?: (place: ThreadPlace) => void
}

const TOGGLES: readonly Toggle[] = [
    { id: 'bold', Icon: Bold, shortcut: { shortcutKey: 'B' }, apply: (chain) => chain.toggleBold() },
    { id: 'italic', Icon: Italic, shortcut: { shortcutKey: 'I' }, apply: (chain) => chain.toggleItalic() },
    { id: 'underline', Icon: Underline, shortcut: { shortcutKey: 'U' }, apply: (chain) => chain.toggleUnderline() },
    { id: 'strike', Icon: Strikethrough, shortcut: { shortcutKey: 'S', hasShiftModifier: true }, apply: (chain) => chain.toggleStrike() },
    { id: 'highlight', Icon: Highlighter, apply: (chain) => chain.toggleHighlight({ color: readMarkerColor() }) },
    { id: 'code', Icon: Code, shortcut: { shortcutKey: 'E' }, apply: (chain) => chain.toggleCode() },
    { id: 'bulletList', Icon: List, shortcut: { shortcutKey: '8', hasShiftModifier: true }, apply: (chain) => chain.toggleBulletList() },
    { id: 'orderedList', Icon: ListOrdered, shortcut: { shortcutKey: '7', hasShiftModifier: true }, apply: (chain) => chain.toggleOrderedList() },
    { id: 'taskList', Icon: ListChecks, shortcut: { shortcutKey: 'L', hasShiftModifier: true }, apply: (chain) => chain.toggleTaskList() },
    { id: 'blockquote', Icon: Quote, apply: (chain) => chain.toggleBlockquote() },
]

export const COMMENT_SHORTCUT = { shortcutKey: 'M', hasShiftModifier: true }
const PINNED_INSERTS = INSERT_COMMANDS.filter(({ id }) => id === 'ai' || id === 'file' || id === 'drawing')

/** The bar over the text, from 768px. */
export const BodyToolbar: FC<BodyToolbarProps> = ({ editor, isLinkOpen, onLinkOpenChange, onInsertRequest, onCommentRequest }) => {
    const t = useTranslations('memo')
    const { style, options } = useBlockStyle(editor)
    const { activeIds, allowedIds } = useEditorState({
        editor,
        selector: ({ editor: current }) => ({
            activeIds: TOGGLES.filter(({ id }) => current.isActive(id)).map(({ id }) => id),
            allowedIds: TOGGLES.filter(({ apply }) => current.isEditable && apply(current.can().chain()).run()).map(({ id }) => id),
        }),
    })

    return (
        <EditorToolbar
            label={t('toolbar')}
            pinned={
                <>
                    {onCommentRequest === undefined ? null : (
                        <EditorToolbarButton
                            label={t('comment.add')}
                            line='start'
                            isWide
                            shortcut={COMMENT_SHORTCUT}
                            onClick={() => onCommentRequest(readThreadPlace(editor))}>
                            <MessageSquarePlus aria-hidden='true' />
                        </EditorToolbarButton>
                    )}
                    <LinkPopover editor={editor} isOpen={isLinkOpen} onOpenChange={onLinkOpenChange} />
                    {PINNED_INSERTS.map(({ id, Icon }) => (
                        <EditorToolbarButton
                            key={id}
                            label={t(`blockName.${id}`)}
                            line='start'
                            isWide
                            disabled={!editor.isEditable}
                            onClick={() => onInsertRequest(id)}>
                            <Icon aria-hidden='true' />
                        </EditorToolbarButton>
                    ))}
                </>
            }>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <BarButton
                        label={options.find(({ value }) => value === style)?.label ?? t('blockName.paragraph')}
                        line='end'
                        trailing={<ChevronDown />}
                        hasSelection
                        disabled={!editor.isEditable}
                    />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' onCloseAutoFocus={(event) => event.preventDefault()}>
                    <RadioMenuGroup
                        aria-label={t('blockStyle')}
                        value={style}
                        options={options}
                        onChange={(id) => void runBlockCommand(editor, id)}
                    />
                </DropdownMenuContent>
            </DropdownMenu>
            <StylePopover editor={editor} />
            {TOGGLES.map(({ id, Icon, shortcut, apply }) => (
                <EditorToolbarButton
                    key={id}
                    label={t(`format.${id}`)}
                    shortcut={shortcut}
                    isActive={activeIds.includes(id)}
                    disabled={!allowedIds.includes(id)}
                    onClick={() => apply(editor.chain().focus()).run()}>
                    <Icon aria-hidden='true' />
                </EditorToolbarButton>
            ))}
            <TableMenu editor={editor} />
            <TextToolsMenu editor={editor} />
        </EditorToolbar>
    )
}
