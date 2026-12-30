'use client'

import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { Ellipsis } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, Fragment } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { changeChecklists, CHECKLIST_ACTIONS, hasChecklist } from '@features/memo/body-editor/checklists'
import { createFoldAll, hasFoldable } from '@features/memo/body-editor/folded-headings'
import { changeColumns, COLUMN_ACTIONS, COLUMN_COUNTS, countColumns } from '@features/memo/body-layout/wrap-block'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

type TextToolsMenuProps = { editor: Editor; className?: string }

const MAX_COLUMNS = Math.max(...COLUMN_COUNTS)
const FOLD_ACTIONS = ['foldAll', 'unfoldAll'] as const
const DELETE_ACTIONS: readonly string[] = ['removeChecked', 'columnRemove']

/** What changes the memo at large: its headings, its checklists and the columns around the cursor. */
export const TextToolsMenu: FC<TextToolsMenuProps> = ({ editor, className }) => {
    const t = useTranslations('memo')
    const { canFold, hasList, columnCount, isEditable } = useEditorState({
        editor,
        selector: ({ editor: { state, isEditable: canChange } }) => ({
            canFold: hasFoldable(state.doc),
            hasList: hasChecklist(state.doc),
            columnCount: countColumns(state),
            isEditable: canChange,
        }),
    })

    const groups = [
        FOLD_ACTIONS.map((id) => ({
            id,
            isDisabled: !canFold,
            run: () => editor.view.dispatch(createFoldAll(editor.state, id === 'foldAll')),
        })),
        CHECKLIST_ACTIONS.map((id) => ({
            id,
            isDisabled: !isEditable || !hasList,
            run: () => editor.view.dispatch(changeChecklists(editor.state, id)),
        })),
        columnCount === 0
            ? []
            : COLUMN_ACTIONS.map((id) => ({
                  id,
                  isDisabled: !isEditable || (id === 'columnAdd' && columnCount === MAX_COLUMNS),
                  run: () => editor.view.dispatch(changeColumns(editor.state, id)),
              })),
    ].filter((group) => group.length > 0)

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <EditorToolbarButton label={t('tool.open')} className={className}>
                    <Ellipsis aria-hidden='true' />
                </EditorToolbarButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' onCloseAutoFocus={(event) => event.preventDefault()}>
                {groups.map((actions, index) => (
                    <Fragment key={actions[0]?.id}>
                        {index === 0 ? null : <DropdownMenuSeparator />}
                        {actions.map(({ id, isDisabled, run }) => (
                            <DropdownMenuItem
                                key={id}
                                disabled={isDisabled}
                                onSelect={() => {
                                    run()
                                    if (editor.isEditable) editor.view.focus()
                                }}
                                className={DELETE_ACTIONS.includes(id) ? DESTRUCTIVE_MENU_ITEM_CLASS : undefined}>
                                {t(`tool.${id}`)}
                            </DropdownMenuItem>
                        ))}
                    </Fragment>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
