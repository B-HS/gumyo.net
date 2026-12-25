'use client'

import Link from 'next/link'
import { useState, type ComponentProps, type FC, type FocusEvent, type PointerEvent, type ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'
import type { BarLine, LinkTargetProps } from '@shared/ui/bar-button'
import { BAR_CELL_STATE_CLASS, BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { isKeyboardFocused } from '@shared/ui/cell-focus'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { ShortcutKbd, type ShortcutKbdProps } from '@shared/ui/shortcut-kbd'

export type BarIconButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'aria-label' | 'asChild'> &
    LinkTargetProps & {
        label: string
        /** Text next to the icon. It stays while the icon turns into the spinner. */
        text?: ReactNode
        hint?: string
        isActive?: boolean
        isBusy?: boolean
        shortcut?: ShortcutKbdProps
        line?: BarLine
        isWide?: boolean
        tooltipSide?: 'top' | 'right' | 'bottom' | 'left'
        hasTooltip?: boolean
        href?: string
        linkComponent?: LinkComponentType
    }

const FADED_ICON_CLASS = 'disabled:opacity-100 disabled:*:opacity-40 aria-disabled:*:opacity-40'

const getStateClass = (isActive: boolean, isBlocked: boolean) => {
    if (isActive) return BAR_CELL_STATE_CLASS.ACTIVE
    return isBlocked ? BAR_CELL_STATE_CLASS.BLOCKED : BAR_CELL_STATE_CLASS.IDLE
}

const getKeyShortcuts = ({ shortcutKey, hasShiftModifier }: ShortcutKbdProps) =>
    ['Meta', 'Control'].map((modifier) => [modifier, hasShiftModifier && 'Shift', shortcutKey].filter(Boolean).join('+')).join(' ')

/**
 * Icon cell that fills a bar and shows its name in a tooltip. `target`, `rel` and `download` are for a cell with `href`.
 */
export const BarIconButton: FC<BarIconButtonProps> = ({
    label,
    text,
    hint,
    isActive,
    isBusy = false,
    shortcut,
    line = 'start',
    isWide = false,
    tooltipSide = 'bottom',
    hasTooltip = true,
    href,
    target,
    rel,
    download,
    linkComponent: LinkComponent = Link,
    type = 'button',
    disabled,
    className,
    children,
    onClick,
    onFocus,
    onPointerDown,
    ...props
}) => {
    const [isTooltipOpen, setIsTooltipOpen] = useState(false)

    const { 'aria-expanded': isExpanded, 'aria-haspopup': popup } = props
    const isLink = href !== undefined && !disabled
    const isBlocked = isBusy || hint !== undefined
    const content = (
        <>
            {isBusy ? <Spinner aria-hidden='true' className='size-3.5 text-current' /> : children}
            {text}
        </>
    )

    const handleFocus = (event: FocusEvent<HTMLButtonElement>) => {
        onFocus?.(event)
        const isReturnedFocus = event.relatedTarget === null && (popup !== undefined || !isKeyboardFocused(event.currentTarget))
        if (isReturnedFocus) event.preventDefault()
    }

    const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event)
        setIsTooltipOpen(false)
    }

    const button = (
        <Button
            data-slot='bar-icon-button'
            asChild={isLink}
            type={isLink ? undefined : type}
            variant='ghost'
            size='bar-icon'
            aria-label={label}
            aria-pressed={isActive}
            aria-busy={isBusy || undefined}
            aria-disabled={isBlocked || undefined}
            aria-keyshortcuts={shortcut && getKeyShortcuts(shortcut)}
            disabled={disabled}
            onClick={isBlocked ? (event) => event.preventDefault() : onClick}
            onFocus={handleFocus}
            onPointerDown={handlePointerDown}
            className={cn(
                BAR_LINE_CLASS[line],
                FADED_ICON_CLASS,
                getStateClass(isActive ?? false, isBlocked),
                isWide && SITE_TRACK.ICON,
                isBusy && 'cursor-progress',
                className,
            )}
            {...props}>
            {isLink ? (
                <LinkComponent href={href} target={target} rel={rel} download={download}>
                    {content}
                </LinkComponent>
            ) : (
                content
            )}
        </Button>
    )
    if (!hasTooltip) return button

    return (
        <Tooltip open={isTooltipOpen} onOpenChange={(nextOpen) => setIsTooltipOpen(nextOpen && !isExpanded)}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent side={tooltipSide} className={cn(hint !== undefined && 'max-w-64 leading-normal')}>
                {hint ?? label}
                {shortcut && hint === undefined ? <ShortcutKbd {...shortcut} /> : null}
            </TooltipContent>
        </Tooltip>
    )
}
