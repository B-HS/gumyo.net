'use client'

import { useState, type FC, type ReactNode } from 'react'
import type { RichTextUrlLabels } from '@features/rich-text/rich-text-editor.type'
import { UrlPopover } from '@features/rich-text/url-popover'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'

export type RichTextUrlPopoverProps = {
    labels: RichTextUrlLabels
    icon: ReactNode
    initialUrl: string
    isActive?: boolean
    isDisabled?: boolean
    isPinned?: boolean
    isValidUrl: (url: string) => boolean
    onApply: (url: string) => void
}

/**
 * Asks for a link or video address. After applying, focus goes where `onApply` puts it instead of back to the toolbar button.
 */
export const RichTextUrlPopover: FC<RichTextUrlPopoverProps> = ({
    labels,
    icon,
    initialUrl,
    isActive,
    isDisabled = false,
    isPinned = false,
    isValidUrl,
    onApply,
}) => {
    const [isOpen, setIsOpen] = useState(false)

    return (
        <UrlPopover
            title={labels.title}
            trigger={
                <EditorToolbarButton
                    label={labels.trigger}
                    line={isPinned ? 'start' : 'end'}
                    isWide={isPinned}
                    isActive={isActive}
                    disabled={isDisabled}>
                    {icon}
                </EditorToolbarButton>
            }
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            align={isPinned ? 'end' : 'start'}
            type='url'
            placeholder={labels.placeholder}
            labels={{ field: labels.field, hint: labels.description, cancel: labels.cancel, apply: labels.apply }}
            initialValue={initialUrl}
            getError={(url) => (isValidUrl(url) ? undefined : labels.invalid)}
            onApply={onApply}
        />
    )
}
