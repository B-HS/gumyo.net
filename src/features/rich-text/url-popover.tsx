'use client'

import { type FC, type ReactElement, type ReactNode, useRef } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { RichTextPopoverField, type RichTextPopoverFieldProps } from '@features/rich-text/rich-text-popover-field'

export type UrlPopoverProps = Omit<RichTextPopoverFieldProps, 'inputMode' | 'onCancel'> & {
    title: string
    trigger: ReactElement
    isOpen: boolean
    onOpenChange: (isOpen: boolean) => void
    align?: 'start' | 'end'
    /** Stands below the field. */
    footer?: ReactNode
    /** Takes the focus when nothing was applied. Left out, it goes back to `trigger`. */
    onLeave?: () => void
}

/** Asks for an address behind a button of an editor toolbar. After applying, focus goes where `onApply` puts it. */
export const UrlPopover: FC<UrlPopoverProps> = ({ title, trigger, isOpen, onOpenChange, align = 'start', footer, onLeave, onApply, ...field }) => {
    const isAppliedRef = useRef(false)

    const handleApply = (url: string) => {
        isAppliedRef.current = true
        onOpenChange(false)
        onApply(url)
    }

    const handleOpenChange = (nextIsOpen: boolean) => {
        if (nextIsOpen) isAppliedRef.current = false
        onOpenChange(nextIsOpen)
    }

    const handleCloseAutoFocus = (event: Event) => {
        if (isAppliedRef.current || onLeave !== undefined) event.preventDefault()
        if (!isAppliedRef.current) onLeave?.()
        isAppliedRef.current = false
    }

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <PopoverContent align={align} aria-label={title} className='w-80 max-w-[calc(100vw-2rem)]' onCloseAutoFocus={handleCloseAutoFocus}>
                <RichTextPopoverField {...field} inputMode='url' onCancel={() => onOpenChange(false)} onApply={handleApply} />
                {footer}
            </PopoverContent>
        </Popover>
    )
}
