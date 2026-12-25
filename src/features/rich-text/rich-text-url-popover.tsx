'use client'

import { useRef, useState, type FC, type ReactNode } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import type { RichTextUrlLabels } from '@features/rich-text/rich-text-editor.type'
import { RichTextPopoverField } from '@features/rich-text/rich-text-popover-field'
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
    const isAppliedRef = useRef(false)
    const [isOpen, setIsOpen] = useState(false)

    const handleOpenChange = (nextIsOpen: boolean) => {
        if (nextIsOpen) isAppliedRef.current = false
        setIsOpen(nextIsOpen)
    }

    const handleApply = (url: string) => {
        isAppliedRef.current = true
        setIsOpen(false)
        onApply(url)
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (isAppliedRef.current) event.preventDefault()
    }

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <EditorToolbarButton
                    label={labels.trigger}
                    line={isPinned ? 'start' : 'end'}
                    isWide={isPinned}
                    isActive={isActive}
                    disabled={isDisabled}>
                    {icon}
                </EditorToolbarButton>
            </PopoverTrigger>
            <PopoverContent
                align={isPinned ? 'end' : 'start'}
                aria-label={labels.title}
                className='w-80 max-w-[calc(100vw-2rem)]'
                onCloseAutoFocus={handleCloseAutoFocus}>
                <RichTextPopoverField
                    type='url'
                    inputMode='url'
                    placeholder={labels.placeholder}
                    labels={{ field: labels.field, hint: labels.description, cancel: labels.cancel, apply: labels.apply }}
                    initialValue={initialUrl}
                    getError={(url) => (isValidUrl(url) ? undefined : labels.invalid)}
                    onCancel={() => setIsOpen(false)}
                    onApply={handleApply}
                />
            </PopoverContent>
        </Popover>
    )
}
