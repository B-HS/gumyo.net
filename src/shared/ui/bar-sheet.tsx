'use client'

import type { FC, MouseEvent, PropsWithChildren, ReactNode, RefObject } from 'react'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@sharpening/core/components/sheet'
import { cn } from '@sharpening/core/lib/cn'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { OverlayBar } from '@shared/ui/overlay-bar'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type BarSheetProps = PropsWithChildren<{
    isOpen: boolean
    /** `rise` comes from below and leaves the top of the page in sight. */
    size: 'menu' | 'detail' | 'chat' | 'rise'
    title: ReactNode
    accessibleTitle?: string
    description: string
    closeLabel: string
    /** Cells in front of the close button. */
    headerActions?: ReactNode
    footer?: ReactNode
    contentClassName?: string
    /** Set it when the content fills the sheet and scrolls by itself, such as a list below a search box. */
    isFilled?: boolean
    /** Takes the focus when the sheet opens, in place of its first button. */
    initialFocusRef?: RefObject<HTMLElement | null>
    onOpenChange: (isOpen: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
    /** Gets every click inside the sheet, also those in the menus and dialogs that were opened from it. */
    onContentClick?: (event: MouseEvent) => void
}>

const SIZE_STYLE = {
    menu: {
        side: 'left',
        variant: 'sidebar',
        className: 'w-72 border-sidebar-border bg-sidebar text-sidebar-foreground',
        line: 'border-sidebar-border',
    },
    detail: { side: 'right', variant: 'panel', className: 'w-80 bg-card', line: 'border-border' },
    chat: { side: 'right', variant: 'panel', className: 'w-full max-w-full bg-card sm:max-w-md', line: 'border-border' },
    rise: { side: 'bottom', variant: 'panel', className: 'h-[85dvh] bg-card', line: 'border-border' },
} as const

/**
 * Sheet with a 40px title bar. Only the body scrolls, and it takes the focus so that text without a control in it can be read with the keyboard.
 * Pass `accessibleTitle` when `title` is a brand link rather than a name for the sheet.
 */
export const BarSheet: FC<BarSheetProps> = ({
    isOpen,
    size,
    title,
    accessibleTitle,
    description,
    closeLabel,
    headerActions,
    footer,
    contentClassName,
    isFilled = false,
    initialFocusRef,
    onOpenChange,
    onCloseAutoFocus,
    onContentClick,
    children,
}) => {
    const { side, variant, className, line } = SIZE_STYLE[size]

    const handleOpenAutoFocus = (event: Event) => {
        if (!initialFocusRef?.current) return

        event.preventDefault()
        initialFocusRef.current.focus()
    }

    return (
        <Sheet open={isOpen} onOpenChange={onOpenChange}>
            <SheetContent
                data-slot='bar-sheet'
                side={side}
                hasCloseButton={false}
                className={cn(className, contentClassName)}
                onOpenAutoFocus={handleOpenAutoFocus}
                onCloseAutoFocus={onCloseAutoFocus}
                onClick={onContentClick}>
                {accessibleTitle ? <SheetTitle className='sr-only'>{accessibleTitle}</SheetTitle> : null}
                <SheetDescription className='sr-only'>{description}</SheetDescription>
                <OverlayBar
                    variant={variant}
                    title={accessibleTitle ? title : <SheetTitle className='truncate text-xs leading-normal'>{title}</SheetTitle>}
                    end={
                        <>
                            {headerActions}
                            <SheetClose asChild>
                                <CloseBarButton label={closeLabel} className={line} />
                            </SheetClose>
                        </>
                    }
                />
                <ScrollFrame tabIndex={0} className='flex-1' contentClassName={isFilled ? 'contents' : 'flex flex-col'}>
                    {children}
                </ScrollFrame>
                {footer ? <div className={cn('flex h-sub-bar shrink-0 items-stretch border-t', line)}>{footer}</div> : null}
            </SheetContent>
        </Sheet>
    )
}
