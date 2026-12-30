'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import { Link2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { RichTextUrlPopover } from '@features/rich-text/rich-text-url-popover'
import { isSafeLinkUrl } from '@shared/lib/is-safe-link-url'

export type LinkPopoverProps = {
    editor: Editor
}

const LINK_MARK_TYPE = 'link'

/** Toolbar cell that links the selected words. Without a selection it writes the address as the words of the link. */
export const LinkPopover: FC<LinkPopoverProps> = ({ editor }) => {
    const t = useTranslations()

    const { linkUrl, isSelectionEmpty } = useEditorState({
        editor,
        selector: ({ editor: current }) => {
            const href: unknown = current.getAttributes(LINK_MARK_TYPE).href

            return {
                linkUrl: current.isActive(LINK_MARK_TYPE) && typeof href === 'string' ? href : null,
                isSelectionEmpty: current.state.selection.empty,
            }
        },
    })

    const handleApply = (href: string) => {
        if (isSelectionEmpty && linkUrl === null) {
            editor
                .chain()
                .focus()
                .insertContent({ type: 'text', text: href, marks: [{ type: LINK_MARK_TYPE, attrs: { href } }] })
                .run()
            return
        }

        editor.chain().focus().extendMarkRange(LINK_MARK_TYPE).setLink({ href }).run()
    }

    return (
        <RichTextUrlPopover
            isPinned
            labels={{
                trigger: t('mail.editor.link'),
                title: t('mail.editor.link'),
                field: t('mail.editor.linkUrl'),
                placeholder: 'https://',
                invalid: t('mail.editor.linkInvalid'),
                cancel: t('ui.cancel'),
                apply: t('mail.editor.linkInsert'),
            }}
            icon={<Link2 aria-hidden='true' />}
            initialUrl={linkUrl ?? ''}
            isActive={linkUrl !== null}
            isValidUrl={isSafeLinkUrl}
            onApply={handleApply}
        />
    )
}
