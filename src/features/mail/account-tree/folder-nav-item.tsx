'use client'

import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { UnreadCount } from '@features/mail/account-tree/unread-count'

type FolderNavItemProps = ComponentProps<'button'> & {
    icon: LucideIcon
    label: string
    isActive: boolean
    unreadCount?: number
}

export const FolderNavItem: FC<FolderNavItemProps> = ({ icon: Icon, label, isActive, unreadCount = 0, className, ...props }) => (
    <button
        type='button'
        aria-current={isActive ? 'page' : undefined}
        className={cn(
            'flex h-8 w-full items-center gap-2.5 ps-8 pe-3 text-start text-xs leading-none transition-colors select-none focus-visible:-outline-offset-1',
            isActive
                ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                : 'text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
            className,
        )}
        {...props}>
        <Icon aria-hidden='true' className='size-4 shrink-0' />
        <span className='min-w-0 flex-1 truncate leading-normal'>{label}</span>
        <UnreadCount count={unreadCount} />
    </button>
)
