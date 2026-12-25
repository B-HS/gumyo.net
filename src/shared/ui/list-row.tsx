import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LIST_ROW_HEIGHT } from '@shared/ui/list-row-height.constant'
import { LIST_ROW_LINK_CLASS, LIST_ROW_SLOT_CLASS } from '@shared/ui/list-row-link.constant'

export type ListRowProps = {
    title: ReactNode
    description?: ReactNode
    leading?: ReactNode
    trailing?: ReactNode
    action?: ReactNode
    href?: string
    onClick?: () => void
    isExternal?: boolean
    isCurrent?: boolean
    /** Lets the row grow and the text wrap. Only for lists whose full text can be read nowhere else. */
    isWrapped?: boolean
    /** Takes the row out of the tab order and the accessibility tree. For a list that keeps the rows that do not fit out of sight. */
    isInert?: boolean
    /** Tooltip of the pressable row. The row covers every other `title` inside it, so put a shortened text or time here in full. */
    linkTitle?: string
    prefetch?: boolean
    linkComponent?: LinkComponentType
    className?: string
}

const MAILTO_PREFIX = 'mailto:'
const EXTERNAL_LINK_PROPS = { target: '_blank', rel: 'noopener noreferrer' } as const

export const ListRow: FC<ListRowProps> = ({
    title,
    description,
    leading,
    trailing,
    action,
    href,
    onClick,
    isExternal = false,
    isCurrent = false,
    isWrapped = false,
    isInert = false,
    linkTitle,
    prefetch,
    linkComponent: LinkComponent = Link,
    className,
}) => {
    const isPressable = href !== undefined || onClick !== undefined
    const isAnchor = href !== undefined && (isExternal || href.startsWith(MAILTO_PREFIX))
    const singleHeight = isWrapped ? LIST_ROW_HEIGHT.SINGLE_WRAPPED : LIST_ROW_HEIGHT.SINGLE
    const doubleHeight = isWrapped ? LIST_ROW_HEIGHT.DOUBLE_WRAPPED : LIST_ROW_HEIGHT.DOUBLE
    const titleProps = {
        title: linkTitle ?? (typeof title === 'string' && !isWrapped ? title : undefined),
        className: cn(
            'block min-w-0 text-start text-xs leading-normal font-medium text-foreground',
            isWrapped ? 'wrap-anywhere' : 'truncate',
            isPressable && LIST_ROW_LINK_CLASS,
        ),
        children: title,
    }

    return (
        <li
            data-slot='list-row'
            inert={isInert}
            className={cn(
                'relative flex border-b border-border',
                description ? doubleHeight : singleHeight,
                isPressable && 'transition-colors duration-150 ease-standard hover:bg-muted/45',
                isCurrent && 'bg-muted/45',
                className,
            )}>
            <div className={cn('flex min-w-0 flex-1 items-center gap-2.5 ps-3.5', !action && 'pe-3.5', isWrapped && 'py-2')}>
                {leading ? <div className={cn('flex shrink-0 items-center', isPressable && LIST_ROW_SLOT_CLASS)}>{leading}</div> : null}
                <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    {isAnchor && <a href={href} onClick={onClick} {...(isExternal && EXTERNAL_LINK_PROPS)} {...titleProps} />}
                    {href !== undefined && !isAnchor && (
                        <LinkComponent
                            href={href}
                            prefetch={prefetch}
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={onClick}
                            {...titleProps}
                        />
                    )}
                    {href === undefined && onClick && <button type='button' onClick={onClick} {...titleProps} />}
                    {!isPressable && <span {...titleProps} />}
                    {description ? (
                        <div
                            className={cn(
                                'min-w-0 text-2xs text-muted-foreground',
                                isWrapped ? 'leading-4 wrap-anywhere' : 'truncate leading-normal',
                                isPressable && LIST_ROW_SLOT_CLASS,
                            )}>
                            {description}
                        </div>
                    ) : null}
                </div>
                {trailing ? (
                    <div className={cn('flex shrink-0 items-center gap-1.5 text-2xs text-muted-foreground', isPressable && LIST_ROW_SLOT_CLASS)}>
                        {trailing}
                    </div>
                ) : null}
            </div>
            {action ? <div className='relative z-10 flex shrink-0'>{action}</div> : null}
        </li>
    )
}
