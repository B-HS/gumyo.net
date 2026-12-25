import Link from 'next/link'
import type { ComponentProps, FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_CELL_STATE_CLASS, BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type BarLine = keyof typeof BAR_LINE_CLASS

export type LinkTargetProps = Pick<ComponentProps<'a'>, 'target' | 'rel' | 'download'>

export type BarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'asChild'> &
    LinkTargetProps & {
        label: string
        icon?: ReactNode
        /** 12px icon after the text, such as the arrow of a cell that opens a menu. */
        trailing?: ReactNode
        tone?: 'default' | 'primary' | 'signal'
        line?: BarLine
        isCollapsible?: boolean
        isActive?: boolean
        hasSelection?: boolean
        isBusy?: boolean
        busyLabel?: string
        /** Blocks the button as `disabled` does, but keeps its focus. For a button that its own press turns off. */
        isBlocked?: boolean
        href?: string
        linkComponent?: LinkComponentType
    }

const TONE_VARIANT = { default: 'ghost', primary: 'default', signal: 'signal' } as const

const getStateClass = ({ isActive, hasSelection, isCollapsible }: Pick<BarButtonProps, 'isActive' | 'hasSelection' | 'isCollapsible'>) => {
    if (isActive) return BAR_CELL_STATE_CLASS.CURRENT
    return hasSelection ? cn(BAR_CELL_STATE_CLASS.SELECTED, isCollapsible && 'max-sm:bg-muted') : BAR_CELL_STATE_CLASS.IDLE
}

/**
 * Text cell that fills a bar. `isActive` inverts the cell for the current page or a switched-on state, so pass `aria-current` or `aria-pressed` with it.
 * `hasSelection` darkens a menu cell whose value is not the default. Both apply to the default tone only, and `className` reaches the outer cell, not the button.
 * `target`, `rel` and `download` are for a cell with `href`. Pass `linkComponent='a'` for a file, which the router must not load ahead.
 */
export const BarButton: FC<BarButtonProps> = ({
    label,
    icon,
    trailing,
    tone = 'default',
    line = 'start',
    isCollapsible = false,
    isActive = false,
    hasSelection = false,
    isBusy = false,
    busyLabel,
    isBlocked = false,
    href,
    target,
    rel,
    download,
    linkComponent: LinkComponent = Link,
    type = 'button',
    disabled,
    className,
    onClick,
    ...props
}) => {
    const isLink = href !== undefined && !disabled
    const isInactive = isBusy || isBlocked
    const iconSlot = icon ? (
        <span aria-hidden='true' className='flex'>
            {icon}
        </span>
    ) : null
    const content = (
        <>
            {isBusy ? <Spinner aria-hidden={busyLabel === undefined} label={busyLabel} className='size-3.5 text-current' /> : iconSlot}
            <span className={cn(isCollapsible && 'max-sm:hidden')}>{label}</span>
            {trailing ? (
                <span aria-hidden='true' className={cn('flex [&_svg]:size-3!', isCollapsible && 'max-sm:hidden')}>
                    {trailing}
                </span>
            ) : null}
        </>
    )

    return (
        <div
            data-slot='bar-button'
            className={cn(
                'flex shrink-0 items-stretch *:min-w-0 *:flex-1',
                BAR_LINE_CLASS[line],
                isCollapsible ? 'w-10 sm:w-auto sm:min-w-20' : 'min-w-20',
                className,
            )}>
            <Button
                asChild={isLink}
                type={isLink ? undefined : type}
                variant={TONE_VARIANT[tone]}
                size='bar-sm'
                aria-label={label}
                aria-busy={isBusy || undefined}
                aria-disabled={isInactive || undefined}
                disabled={disabled}
                onClick={isInactive ? (event) => event.preventDefault() : onClick}
                className={cn(
                    tone === 'default' && getStateClass({ isActive, hasSelection, isCollapsible }),
                    isCollapsible && 'max-sm:px-0',
                    isInactive && 'opacity-40',
                    isBusy && 'cursor-progress',
                    isBlocked && 'pointer-events-none',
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
        </div>
    )
}
