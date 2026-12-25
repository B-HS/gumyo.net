import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LIST_ROW_HEIGHT } from '@shared/ui/list-row-height.constant'
import { LIST_ROW_LINK_CLASS, LIST_ROW_LINK_TITLE_SEPARATOR, LIST_ROW_SLOT_CLASS } from '@shared/ui/list-row-link.constant'
import { UserAvatar } from '@shared/ui/user-avatar'

export type UserRowProps = {
    name: string
    avatarUrl: string | null
    handle?: string | null
    description?: ReactNode
    href?: string
    isRowLink?: boolean
    trailing?: ReactNode
    action?: ReactNode
    linkComponent?: LinkComponentType
    className?: string
}

const NAME_CLASS = 'truncate text-xs leading-4 font-medium text-foreground'
const HANDLE_PREFIX = '@'

export const UserRow: FC<UserRowProps> = ({
    name,
    avatarUrl,
    handle,
    description,
    href,
    isRowLink = false,
    trailing,
    action,
    linkComponent: LinkComponent = Link,
    className,
}) => {
    const handleText = handle ? `${HANDLE_PREFIX}${handle}` : null
    const secondLine = description ?? handleText
    const secondLineTitle = typeof secondLine === 'string' ? secondLine : undefined
    const isWholeRowLink = href !== undefined && isRowLink
    const coveredText = isWholeRowLink ? secondLineTitle : undefined

    return (
        <li
            data-slot='user-row'
            className={cn(
                'relative flex border-b border-border',
                LIST_ROW_HEIGHT.DOUBLE,
                isWholeRowLink && 'transition-colors duration-150 ease-standard hover:bg-muted/45',
                className,
            )}>
            <div className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5'>
                <UserAvatar name={name} avatarUrl={avatarUrl} />
                <div className='flex min-w-0 flex-1 flex-col'>
                    {href ? (
                        <LinkComponent
                            href={href}
                            title={coveredText ? [name, coveredText].join(LIST_ROW_LINK_TITLE_SEPARATOR) : name}
                            aria-description={coveredText}
                            className={cn(NAME_CLASS, isRowLink ? LIST_ROW_LINK_CLASS : 'max-w-full self-start hover:underline')}>
                            {name}
                        </LinkComponent>
                    ) : (
                        <span title={name} className={NAME_CLASS}>
                            {name}
                        </span>
                    )}
                    {secondLine ? (
                        <div
                            title={secondLineTitle}
                            className={cn(
                                'truncate text-2xs leading-4 text-muted-foreground',
                                secondLine === handleText && 'font-mono',
                                isWholeRowLink && LIST_ROW_SLOT_CLASS,
                            )}>
                            {secondLine}
                        </div>
                    ) : null}
                </div>
                {trailing ? (
                    <div className={cn('flex shrink-0 items-center gap-2 text-2xs text-muted-foreground', isWholeRowLink && LIST_ROW_SLOT_CLASS)}>
                        {trailing}
                    </div>
                ) : null}
            </div>
            {action ? <div className='relative z-10 flex shrink-0'>{action}</div> : null}
        </li>
    )
}
