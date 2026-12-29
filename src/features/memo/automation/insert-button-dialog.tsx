'use client'

import type { Editor } from '@tiptap/core'
import type { FC } from 'react'
import { createButtonHref } from '@entities/memo/automation/button-link'
import { AutomationDialog } from '@features/memo/automation/automation-dialog'

type InsertButtonDialogProps = { editor: Editor; pageId: string; onOpenChange: (isOpen: boolean) => void }

/** Makes a button and puts it where the cursor is. */
export const InsertButtonDialog: FC<InsertButtonDialogProps> = ({ editor, pageId, onOpenChange }) => (
    <AutomationDialog
        automation={null}
        pageId={pageId}
        source={undefined}
        onSaved={({ id, name }) =>
            editor
                .chain()
                .focus()
                .insertContent([
                    { type: 'text', text: name, marks: [{ type: 'link', attrs: { href: createButtonHref(id) } }] },
                    { type: 'text', text: ' ' },
                ])
                .run()
        }
        onOpenChange={onOpenChange}
        onCloseAutoFocus={(event) => {
            event.preventDefault()
            editor.commands.focus()
        }}
    />
)
